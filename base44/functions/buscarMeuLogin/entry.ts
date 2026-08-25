import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

// Retorna os dados atuais do LoginUsuario pelo id. Usado pelo Layout para
// atualizar o localStorage do usuário logado (setores_permitidos,
// secador_vinculado).
//
// Segurança: exige usuário autenticado (base44.auth.me()) E autoriza apenas
// admins. O id do LoginUsuario é distinto do id do usuário Base44 (entidades
// separadas, sem campo compartilhado), então não há como verificar posse do
// id — permitir qualquer usuário autenticado consultar qualquer LoginUsuario
// seria um IDOR (CWE-639). Restringir a admin fecha o IDOR; o dado exposto é
// apenas de perfil (sem senha). Não-admins mantêm os dados do localStorage
// (o Layout já lida com a falha em try/catch).
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const { id } = body;
    if (!id) return Response.json({ error: 'id obrigatório' }, { status: 400 });

    const u = await base44.asServiceRole.entities.LoginUsuario.get(id);
    if (!u) return Response.json({ error: 'LoginUsuario nao encontrado' }, { status: 404 });

    return Response.json({
      id: u.id,
      usuario: u.usuario,
      nome_completo: u.nome_completo,
      tipo: u.tipo,
      setores_permitidos: u.setores_permitidos || [],
      secador_vinculado: u.secador_vinculado || ''
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}