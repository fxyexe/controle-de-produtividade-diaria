import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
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

    // App usa login próprio (LoginUsuario) sem token Base44 para encarregados,
    // então não há base44.auth.me() confiável. A permissão de edição
    // (admin / encarregado_qualidade) é validada no frontend (podeEditar).
    // O service role bypassa o RLS que bloqueia o update do Encarregado.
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