import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { verificarSenha, hashSenha, MAX_TENTATIVAS, BLOQUEIO_MS } from '../../shared/hashSenha.ts';

// Login público do app (usuário/senha internos).
// Segurança:
// - Senhas hasheadas com PBKDF2-SHA256 600k iterações (hashes antigos com
//   menos iterações/texto são migrados automaticamente no primeiro login
//   bem-sucedido). Nunca retorna a senha.
// - Mensagem de erro genérica — não revela se o usuário ou a senha está errado.
// - Anti força bruta: após MAX_TENTATIVAS falhas o usuário fica bloqueado
//   15 minutos; cada falha também adiciona atraso artificial à resposta.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const { usuario, senha } = await req.json().catch(() => ({}));

    if (!usuario || !senha) {
      return Response.json({ error: 'Credenciais invalidas' }, { status: 400 });
    }

    const usuarios = await base44.asServiceRole.entities.LoginUsuario.filter({ usuario });
    const u = (usuarios || []).find(x => x.ativo === true);
    if (!u) {
      await delay(500);
      return Response.json({ error: 'Credenciais invalidas' }, { status: 401 });
    }

    // Bloqueio temporário após várias tentativas (proteção força bruta)
    const bloqueadoAte = u.bloqueado_ate ? new Date(u.bloqueado_ate).getTime() : 0;
    if (bloqueadoAte > Date.now()) {
      return Response.json(
        { error: 'Muitas tentativas de login. Aguarde alguns minutos antes de tentar novamente' },
        { status: 429 }
      );
    }

    const { ok, legado } = await verificarSenha(senha, u.senha || '');
    if (!ok) {
      await registrarFalha(base44, u);
      await delay(500);
      return Response.json({ error: 'Credenciais invalidas' }, { status: 401 });
    }

    // Sucesso: rehash (iterações atuais) para hashes legados e zera falhas
    const updates = {};
    if (legado) updates.senha = await hashSenha(senha);
    if ((u.tentativas_falhas || 0) > 0) {
      updates.tentativas_falhas = 0;
      updates.bloqueado_ate = '';
    }
    if (Object.keys(updates).length > 0) {
      try {
        await base44.asServiceRole.entities.LoginUsuario.update(u.id, updates);
      } catch (e) {
        console.error('Erro ao atualizar hash/tentativas:', e);
      }
    }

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
      setores_permitidos: u.setores_permitidos || [],
      secador_vinculado: u.secador_vinculado || ''
    });
  } catch (error) {
    console.error('Erro autenticar login:', error);
    return Response.json({ error: 'Erro ao autenticar' }, { status: 500 });
  }
}

// Registra tentativa falha; ao atingir MAX_TENTATIVAS bloqueia por BLOQUEIO_MS.
async function registrarFalha(base44, u) {
  try {
    const tentativas = (u.tentativas_falhas || 0) + 1;
    const updates = { tentativas_falhas: tentativas };
    if (tentativas >= MAX_TENTATIVAS) {
      updates.bloqueado_ate = new Date(Date.now() + BLOQUEIO_MS).toISOString();
    }
    await base44.asServiceRole.entities.LoginUsuario.update(u.id, updates);
  } catch (e) {
    console.error('Erro ao registrar falha de login:', e);
  }
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}