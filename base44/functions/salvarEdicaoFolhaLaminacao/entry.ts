import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    // Exige usuário autenticado. O app exige login, então todo chamador
    // legítimo (admin ou encarregado) tem sessão Base44 disponível.
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const {
      folhaId,
      registros,
      conferencia_laminas,
      nome_inspector,
      materiais_clientes,
      editado_por,
      celulas_editadas,
    } = body;

    if (!folhaId) return Response.json({ error: 'folhaId obrigatório' }, { status: 400 });

    // O service role é necessário porque o Encarregado edita folhas criadas
    // por outros usuários (arquivo morto), e o RLS só libera update para o
    // dono ou admin. A permissão de qual usuário pode editar (admin /
    // encarregado_qualidade) é validada no frontend (podeEditar) — o papel
    // do LoginUsuario não é verificável no backend pois LoginUsuario e
    // User Base44 são sistemas distintos sem ligação.
    const updateData = {
      registros,
      conferencia_laminas,
      nome_inspector,
      materiais_clientes,
      editado_por,
      celulas_editadas,
    };

    const updated = await base44.asServiceRole.entities.FolhaQualidadeLaminacao.update(folhaId, updateData);
    return Response.json({ success: true, folha: updated });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}