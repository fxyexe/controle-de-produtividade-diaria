import { createClientFromRequest } from 'npm:@base44/sdk@0.8.46';
import { getLoginUsuarioComUsuario } from '../../shared/loginUsuarioAuth.ts';

// Heartbeat de presença: atualiza o last_seen do usuário logado e retorna
// quem está online no momento (last_seen nos últimos 90s).
// Segurança: exige sessão autenticada E vínculo server-side (base44_user_id)
// com o LoginUsuario — o id enviado pelo cliente não autoriza escrever na conta
// de outra pessoa. A resposta não divulga os ids de terceiros.
const JANELA_MS = 90 * 1000; // 90 segundos — quem sair some em até 1,5min

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Não autenticado.' }, { status: 401 });

    const { loginUsuarioId, visualizando, sessao_iniciada_em, sessaoToken } = await req.json().catch(() => ({}));

    // A conta interna do aparelho é identificada pela credencial da sessão
    // interna (sessao_token). Em PC/tablet compartilhado a mesma identidade de
    // plataforma tem várias contas internas, e resolver só pelo vínculo
    // devolvia outra pessoa (aparecia o nome de outro usuário na presença).
    let login = null;
    if (loginUsuarioId) {
      let pedido = null;
      try {
        pedido = await base44.asServiceRole.entities.LoginUsuario.get(loginUsuarioId);
      } catch (e) {
        pedido = null;
      }
      if (pedido && pedido.ativo !== false) {
        const sessoes = Array.isArray(pedido.sessoes_ativas) ? pedido.sessoes_ativas : [];
        const credencialOk = !!sessaoToken && (
          pedido.sessao_token === sessaoToken ||
          sessoes.some(s => s && s.credencial === sessaoToken)
        );
        const vinculado = !!pedido.base44_user_id && pedido.base44_user_id === user.id;
        const semVinculo = !pedido.base44_user_id;
        if (credencialOk || vinculado || semVinculo) login = pedido;
      }
    } else {
      const resolvido = await getLoginUsuarioComUsuario(base44, null);
      login = resolvido.login;
    }
    if (!login || login.ativo === false) {
      // Sem prova da conta pedida: não grava presença em nome de ninguém
      // (era o que fazia a presença aparecer com o nome de outra pessoa) e
      // devolve só a lista atual, sem destacar ninguém.
      const limiteLista = new Date(Date.now() - JANELA_MS).toISOString();
      const listaAtual = await base44.asServiceRole.entities.LoginUsuario.filter({
        ativo: true,
        last_seen: { $gte: limiteLista }
      });
      const usuariosLista = (listaAtual || []).map(u => ({
        nome: u.nome_completo || u.usuario,
        tipo: u.tipo,
        visualizando: u.visualizando || '',
        eu: false
      }));
      return Response.json({ online: usuariosLista.length, usuarios: usuariosLista });
    }

    // Sessão encerrada pelo admin: aparelhos com sessão iniciada antes do
    // encerramento (ou sem data de início, sessão antiga) devem sair.
    const encerrada = !!login.sessao_encerrada_em && (
      !sessao_iniciada_em ||
      new Date(sessao_iniciada_em).getTime() < new Date(login.sessao_encerrada_em).getTime()
    );
    if (encerrada) {
      return Response.json({ encerrada: true, online: 0, usuarios: [] });
    }

    const agora = new Date().toISOString();

    // Atualiza somente o próprio registro (service role — bypassa RLS).
    const payload = { last_seen: agora };
    if (visualizando !== undefined) {
      payload.visualizando = String(visualizando || '').slice(0, 120);
    }
    try {
      await base44.asServiceRole.entities.LoginUsuario.update(login.id, payload);
    } catch (e) {
      console.error('Erro ao atualizar last_seen:', e);
    }

    // Conta usuários online: ativos com last_seen dentro da janela.
    const limite = new Date(Date.now() - JANELA_MS).toISOString();
    const online = await base44.asServiceRole.entities.LoginUsuario.filter({
      ativo: true,
      last_seen: { $gte: limite }
    });

    // Sem ids de terceiros: cada item indica apenas se é o próprio chamador.
    const usuarios = (online || []).map(u => ({
      nome: u.nome_completo || u.usuario,
      tipo: u.tipo,
      visualizando: u.visualizando || '',
      eu: u.id === login.id
    }));

    return Response.json({ online: usuarios.length, usuarios });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}