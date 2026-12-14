import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { verificarSenha, hashSenha, MAX_TENTATIVAS, BLOQUEIO_MS } from '../../shared/hashSenha.ts';
import { secadorPorUsuario } from '../../shared/secadorUsuario.ts';

// Login público do app (usuário/senha internos).
// Segurança:
// - Senhas hasheadas com PBKDF2-SHA256 100k iterações (hashes antigos são
//   rehashados automaticamente no primeiro login bem-sucedido). Nunca retorna a senha.
// - Mensagens de erro genéricas — não revelam se o usuário ou a senha está errado
//   (usuário inexistente recebe a mesma mensagem e o mesmo atraso de senha errada).
// - Anti força bruta (server-side; trocar parâmetros da requisição não contorna):
//   1) POR CONTA: máximo MAX_TENTATIVAS falhas em 15 minutos — contadas na
//      auditoria (imune a condições de corrida), e o contador zera após um login
//      bem-sucedido. Bloqueio de duração fixa: tentaivas durante o bloqueio não
//      são registradas nem prolongam o bloqueio — ninguém trava a conta de outra
//      pessoa permanentemente.
//   2) POR IP: cada IP acumula no máximo MAX_FALHAS_IP falhas (somando todas as
//      contas) em 15 minutos; acima disso o IP fica bloqueado por 15 minutos —
//      impede contornar o bloqueio por conta atacando várias contas de uma vez.
// - Auditoria: toda falha, bloqueio e sucesso é registrado em RegistroLoginAuditoria
//   (acessível só a admins) com usuário, IP, evento e timestamp; as falhas da
//   janela são a base do rate limiting por conta e por IP.

const JANELA_MS = 15 * 60 * 1000; // janela de contagem: 15 minutos
const MAX_FALHAS_IP = 10;         // falhas somadas de todas as contas por IP antes de bloquear o IP

const MSG_GENERICA = 'Credenciais invalidas';
const MSG_BLOQUEIO = 'Muitas tentativas de login. Aguarde alguns minutos antes de tentar novamente';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const { usuario, senha } = await req.json().catch(() => ({}));

    if (!usuario || !senha) {
      return Response.json({ error: MSG_GENERICA }, { status: 400 });
    }

    const ip = extrairIp(req);
    const agora = Date.now();
    const janelaInicio = new Date(agora - JANELA_MS).toISOString();

    // ---- Rate limiting por IP (server-side; trocar o usuário na requisição não zera) ----
    const falhasIp = await contar(base44, { ip, evento: 'falha', created_date: { $gte: janelaInicio } });
    if (falhasIp >= MAX_FALHAS_IP) {
      const segundos = await segundosRestantes(base44, { ip, evento: 'falha' });
      return Response.json({ error: MSG_BLOQUEIO, bloqueio_segundos: segundos }, { status: 429 });
    }

    const usuarios = await base44.asServiceRole.entities.LoginUsuario.filter({ usuario });
    const u = (usuarios || []).find(x => x.ativo === true);
    if (!u) {
      // Não revela existência: mesma mensagem e mesmo atraso de uma senha errada.
      await registrarAuditoria(base44, String(usuario), ip, 'falha', 'Usuário inexistente');
      await delay(500);
      return Response.json({ error: MSG_GENERICA }, { status: 401 });
    }

    // ---- Rate limiting por conta: falhas da conta na janela de 15 minutos ----
    // Contagem vem da auditoria (gravação atômica por tentativa), então
    // requisições paralelas não "perdem" falhas e não há contador manipulável
    // pelo cliente. A janela reinicia após um login bem-sucedido.
    const inicioJanelaConta = await inicioJanelaUsuario(base44, u.usuario, janelaInicio);
    const falhasConta = await contar(base44, { usuario: u.usuario, evento: 'falha', created_date: { $gte: inicioJanelaConta } });
    if (falhasConta >= MAX_TENTATIVAS) {
      // Bloqueio de duração fixa: termina 15 min após a 5ª falha (tentativas
      // durante o bloqueio não geram novos registros nem o prolongam).
      const segundos = await segundosRestantesConta(base44, u);
      await delay(500); // mesmo atraso de senha errada (não vira oráculo de existência)
      return Response.json({ error: MSG_BLOQUEIO, bloqueio_segundos: segundos }, { status: 429 });
    }

    const { ok, legado } = await verificarSenha(senha, u.senha || '');
    if (!ok) {
      await registrarAuditoria(base44, u.usuario, ip, 'falha', 'Senha incorreta');
      const totalApos = await contar(base44, { usuario: u.usuario, evento: 'falha', created_date: { $gte: inicioJanelaConta } });
      const bloqueou = totalApos >= MAX_TENTATIVAS;
      try {
        // Campos na conta = visibilidade para o admin; a aplicação real usa a auditoria.
        const updates = { tentativas_falhas: totalApos, primeira_falha_janela: inicioJanelaConta };
        if (bloqueou) updates.bloqueado_ate = new Date(agora + BLOQUEIO_MS).toISOString();
        await base44.asServiceRole.entities.LoginUsuario.update(u.id, updates);
      } catch (e) {
        console.error('Erro ao atualizar contador de tentativas:', e);
      }
      if (bloqueou) {
        await registrarAuditoria(base44, u.usuario, ip, 'bloqueio_conta', 'Conta bloqueada por 15 minutos após 5 falhas em 15 minutos');
      }
      await delay(500);
      return Response.json({ error: MSG_GENERICA }, { status: 401 });
    }

    // Sucesso: rehash (iterações atuais) para hashes legados e zera falhas/bloqueio.
    const updates = {};

    // Credencial da sessão interna: é o que as funções de gravação validam no
    // servidor. Não depende da conta de plataforma do aparelho (em tablet
    // compartilhado ela muda e derrubava a finalização das folhas).
    const sessaoToken = `${crypto.randomUUID().replace(/-/g, '')}${crypto.randomUUID().replace(/-/g, '')}`;
    updates.sessao_token = sessaoToken;
    // Cada aparelho guarda a própria credencial: entrar em outro tablet NÃO
    // derruba a sessão dos que já estavam logados (antes só existia uma por
    // conta e o segundo login invalidava o primeiro, travando a finalização).
    const sessoesAnteriores = Array.isArray(u.sessoes_ativas) ? u.sessoes_ativas : [];
    updates.sessoes_ativas = [
      ...sessoesAnteriores.filter(s => s && s.credencial),
      { credencial: sessaoToken, criada_em: new Date().toISOString() }
    ].slice(-30);

    // Vínculo automático do secador pelo nome de usuário (OMECO01/OMECO02/
    // INDUMEC/FEZER): corrige contas criadas antes da regra e libera o setor.
    const secadorDerivado = secadorPorUsuario(u.secador_vinculado) || secadorPorUsuario(u.usuario);
    const setores = Array.isArray(u.setores_permitidos) ? [...u.setores_permitidos] : [];
    if (secadorDerivado && !setores.includes('secador')) setores.push('secador');
    if (secadorDerivado && u.secador_vinculado !== secadorDerivado) updates.secador_vinculado = secadorDerivado;
    if (setores.length !== (u.setores_permitidos || []).length) updates.setores_permitidos = setores;

    if (legado) updates.senha = await hashSenha(senha);
    if ((u.tentativas_falhas || 0) > 0 || u.bloqueado_ate || u.primeira_falha_janela) {
      updates.tentativas_falhas = 0;
      updates.bloqueado_ate = '';
      updates.primeira_falha_janela = '';
    }
    if (Object.keys(updates).length > 0) {
      try {
        await base44.asServiceRole.entities.LoginUsuario.update(u.id, updates);
      } catch (e) {
        console.error('Erro ao atualizar hash/tentativas:', e);
      }
    }
    await registrarAuditoria(base44, u.usuario, ip, 'sucesso', '');

    // Vínculo seguro: liga a conta interna à identidade Base44 do chamador.
    // As funções de edição/nome autorizam por esse vínculo (nunca por ID do cliente).
    try {
      const caller = await base44.auth.me();
      if (caller && caller.id && u.base44_user_id !== caller.id) {
        await base44.asServiceRole.entities.LoginUsuario.update(u.id, { base44_user_id: caller.id });
      }
    } catch (e) {
      console.error('Erro ao vincular identidade Base44:', e);
    }

    return Response.json({
      id: u.id,
      usuario: u.usuario,
      nome_completo: u.nome_completo,
      tipo: u.tipo,
      setores_permitidos: setores,
      secador_vinculado: secadorDerivado,
      sessao_token: sessaoToken
    });
  } catch (error) {
    console.error('Erro autenticar login:', error);
    return Response.json({ error: MSG_GENERICA }, { status: 500 });
  }
}

// Início da janela de contagem da conta: se houve um login bem-sucedido mais
// recente que o início da janela, a contagem recomeça a partir dele
// (contador zera no sucesso).
async function inicioJanelaUsuario(base44, usuario, janelaInicio) {
  try {
    const sucessos = await base44.asServiceRole.entities.RegistroLoginAuditoria.filter(
      { usuario, evento: 'sucesso' },
      { sort: '-created_date', limit: 1, fields: ['created_date'] }
    );
    const ultimoSucesso = (sucessos.items || [])[0];
    return ultimoSucesso && ultimoSucesso.created_date > janelaInicio
      ? ultimoSucesso.created_date
      : janelaInicio;
  } catch (e) {
    console.error('Erro ao buscar último login bem-sucedido:', e);
    return janelaInicio;
  }
}

// Conta eventos na auditoria (server-side) — base do rate limiting por conta e por IP.
async function contar(base44, query) {
  try {
    return await base44.asServiceRole.entities.RegistroLoginAuditoria.count(query);
  } catch (e) {
    console.error('Erro ao consultar auditoria de logins:', e);
    return 0; // falha ao consultar não trava o login (demais camadas continuam valendo)
  }
}

// Grava evento de auditoria (falha, bloqueio ou sucesso).
async function registrarAuditoria(base44, usuario, ip, evento, detalhe) {
  try {
    await base44.asServiceRole.entities.RegistroLoginAuditoria.create({
      usuario: String(usuario || '').slice(0, 120),
      ip: String(ip || '').slice(0, 60),
      evento,
      detalhe: String(detalhe || '').slice(0, 200)
    });
  } catch (e) {
    console.error('Erro ao gravar auditoria de login:', e);
  }
}

// Segundos restantes do bloqueio (alimenta o contador na tela de login).
// Por conta: usa bloqueado_ate (fixado na 5ª falha); fallback: última falha + 15 min.
async function segundosRestantesConta(base44, u) {
  try {
    if (u.bloqueado_ate) {
      const rest = Math.ceil((new Date(u.bloqueado_ate).getTime() - Date.now()) / 1000);
      if (rest > 0) return rest;
    }
  } catch (e) { /* segue para o fallback */ }
  return await segundosRestantes(base44, { usuario: u.usuario, evento: 'falha' });
}

async function segundosRestantes(base44, query) {
  try {
    const ult = await base44.asServiceRole.entities.RegistroLoginAuditoria.filter(
      query, { sort: '-created_date', limit: 1, fields: ['created_date'] }
    );
    const ultimo = (ult.items || [])[0];
    if (!ultimo) return BLOQUEIO_MS / 1000;
    const rest = Math.ceil((new Date(ultimo.created_date).getTime() + BLOQUEIO_MS - Date.now()) / 1000);
    return rest > 0 ? rest : BLOQUEIO_MS / 1000;
  } catch (e) {
    return BLOQUEIO_MS / 1000;
  }
}

// IP de origem da requisição: só cabeçalhos definidos pela plataforma/proxy.
// O PRIMEIRO valor de x-forwarded-for é controlado pelo cliente (spoofável) e
// permitia contornar o bloqueio por IP e forjar a auditoria; por isso ele é
// ignorado — usa-se cf-connecting-ip, x-real-ip ou o último salto do
// x-forwarded-for (acrescentado pelo proxy confiável).
function extrairIp(req) {
  const cf = (req.headers.get('cf-connecting-ip') || '').trim();
  if (cf) return cf;
  const real = (req.headers.get('x-real-ip') || '').trim();
  if (real) return real;
  const saltos = (req.headers.get('x-forwarded-for') || '')
    .split(',')
    .map(p => p.trim())
    .filter(Boolean);
  return saltos.length ? saltos[saltos.length - 1] : 'desconhecido';
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}