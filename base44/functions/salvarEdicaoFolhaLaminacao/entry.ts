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

    // Usa o client do próprio usuário (NÃO service role) para que o RLS da
    // entidade seja respeitado: somente o criador (created_by_id) ou admin
    // podem atualizar a folha. Isso fecha o bypass onde qualquer usuário
    // autenticado poderia sobrescrever folhas de outros passando um folhaId
    // arbitrário. O service role anterior invalidava a regra de RLS.
    const updateData = {
      registros,
      conferencia_laminas,
      nome_inspector,
      materiais_clientes,
      editado_por,
      celulas_editadas,
    };

    try {
      const updated = await base44.entities.FolhaQualidadeLaminacao.update(folhaId, updateData);
      return Response.json({ success: true, folha: updated });
    } catch (e) {
      // RLS negando update (usuário não é dono nem admin) → 403
      const msg = e?.message || String(e);
      if (/forbidden|permission|rls|403/i.test(msg) || e?.status === 403) {
        return Response.json({ error: 'Forbidden: sem permissão para editar esta folha' }, { status: 403 });
      }
      throw e;
    }
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}