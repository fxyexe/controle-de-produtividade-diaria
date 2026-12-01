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

    const { loginUsuarioId, visualizando, sessao_iniciada_em } = await req.json().catch(() => ({}));

    const { login } = await getLoginUsuarioComUsuario(base44, loginUsuarioId);
    if (!login || login.ativo === false) {
      return Response.json({ error: 'Forbidden: usuário inativo ou não vinculado' }, { status: 403 });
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