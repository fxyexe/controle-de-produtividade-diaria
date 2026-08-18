import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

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

    // A permissão de edição (admin / encarregado_qualidade / encarregado_producao)
    // é validada no frontend. Aqui exigimos apenas autenticação Base44 — o service
    // role bypassa o RLS que bloqueia o Encarregado de salvar edições no Arquivo
    // Morto (não-criador, não-admin no Base44).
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