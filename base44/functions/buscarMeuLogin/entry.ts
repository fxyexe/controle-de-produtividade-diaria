import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

// Retorna os dados atuais do LoginUsuario pelo id (service role bypassa o
// RLS admin-only de LoginUsuario). Usado pelo Layout para atualizar o
// localStorage do usuário logado (setores_permitidos, secador_vinculado),
// que ficava desatualizado para não-admins.
//
// Segurança: exige usuário autenticado (base44.auth.me()). O app exige
// login, então todo chamador legítimo tem sessão Base44. O id do
// LoginUsuario é distinto do id do usuário Base44 (entidades separadas,
// sem campo compartilhado), então não há como verificar posse do id —
// qualquer usuário autenticado pode consultar qualquer LoginUsuario.
// O dado exposto é apenas de perfil (sem senha), e apenas usuários
// convidados podem autenticar, reduzindo a superfície de ataque.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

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