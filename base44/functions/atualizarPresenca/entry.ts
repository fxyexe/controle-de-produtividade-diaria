import { createClientFromRequest } from 'npm:@base44/sdk@0.8.46';

// Heartbeat de presença: atualiza o last_seen do usuário logado e retorna
// quantos usuários estão online no momento (last_seen nos últimos 3 minutos).
// Autorização via LoginUsuario (service role — LoginUsuario tem RLS admin-only),
// sem depender do auth da plataforma (o app usa login próprio).
const JANELA_MS = 90 * 1000; // 90 segundos — quem sair some em até 1,5min

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const { loginUsuarioId, visualizando } = await req.json().catch(() => ({}));

    if (!loginUsuarioId) {
      return Response.json({ error: 'loginUsuarioId obrigatório' }, { status: 400 });
    }

    // Valida que o usuário existe (service role).
    let loginUsuario;
    try {
      loginUsuario = await base44.asServiceRole.entities.LoginUsuario.get(loginUsuarioId);
    } catch (e) {
      return Response.json({ error: 'Forbidden: usuário não encontrado' }, { status: 403 });
    }
    if (!loginUsuario || loginUsuario.ativo === false) {
      return Response.json({ error: 'Forbidden: usuário inativo' }, { status: 403 });
    }

    const agora = new Date().toISOString();

    // Atualiza last_seen (e o que está visualizando, se informado) do próprio
    // usuário (service role — bypassa RLS).
    const payload = { last_seen: agora };
    if (visualizando !== undefined) {
      payload.visualizando = String(visualizando || '');
    }
    try {
      await base44.asServiceRole.entities.LoginUsuario.update(loginUsuarioId, payload);
    } catch (e) {
      console.error('Erro ao atualizar last_seen:', e);
    }

    // Conta usuários online: ativos com last_seen dentro da janela.
    const limite = new Date(Date.now() - JANELA_MS).toISOString();
    const online = await base44.asServiceRole.entities.LoginUsuario.filter({
      ativo: true,
      last_seen: { $gte: limite }
    });

    const usuarios = (online || []).map(u => ({
      id: u.id,
      nome: u.nome_completo || u.usuario,
      tipo: u.tipo,
      visualizando: u.visualizando || ''
    }));

    return Response.json({ online: usuarios.length, usuarios });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}