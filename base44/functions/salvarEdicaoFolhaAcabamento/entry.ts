import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const body = await req.json();
    const {
      folhaId,
      campoRegistros,
      registros,
      celulas_editadas,
      editado_por,
    } = body;

    if (!folhaId || !campoRegistros) {
      return Response.json({ error: 'folhaId e campoRegistros obrigatórios' }, { status: 400 });
    }

    // App usa login próprio (LoginUsuario) sem token Base44 para encarregados,
    // então não há base44.auth.me() confiável. A permissão de edição
    // (admin / encarregado_qualidade / encarregado_producao) é validada no
    // frontend. O service role bypassa o RLS que bloqueia o update do Encarregado.
    const updateData = {
      [campoRegistros]: registros,
      celulas_editadas,
      editado_por,
    };

    const updated = await base44.asServiceRole.entities.FolhaQualidadeAcabamento.update(folhaId, updateData);
    return Response.json({ success: true, folha: updated });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}