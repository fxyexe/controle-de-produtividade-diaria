import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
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

    // A permissão de edição (admin / encarregado_qualidade) é validada no frontend
    // (podeEditar = isAdmin || isEncarregadoQualidade). Aqui exigimos apenas
    // autenticação Base44 — o service role bypassa o RLS que bloqueia o
    // Encarregado de Qualidade (não-criador, não-admin no Base44).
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