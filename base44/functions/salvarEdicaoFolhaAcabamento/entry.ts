import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

// Tipos autorizados a editar folhas de qualidade do acabamento (inclusive
// finalizadas — Arquivo Morto). O RLS da entidade só libera update para o
// criador ou admin quando status === 'finalizada', o que bloqueia os
// encarregados (role Base44 'user'). Aqui a autorização é feita via
// LoginUsuario.tipo (service role), e o update roda em service role para
// bypassar o RLS — já checado o tipo do chamador.
const TIPOS_AUTORIZADOS = ['admin', 'encarregado_qualidade', 'encarregado_producao'];

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const {
      folhaId,
      loginUsuarioId,
      campoRegistros,
      registros,
      registros_temperaturas_prensas,
      data,
      responsavel,
      obs,
      turno,
      celulas_editadas,
      editado_por,
    } = body;

    if (!folhaId) {
      return Response.json({ error: 'folhaId obrigatório' }, { status: 400 });
    }
    if (!loginUsuarioId) {
      return Response.json({ error: 'loginUsuarioId obrigatório' }, { status: 400 });
    }

    // Autoriza via LoginUsuario (service role — LoginUsuario tem RLS admin-only).
    let loginUsuario;
    try {
      loginUsuario = await base44.asServiceRole.entities.LoginUsuario.get(loginUsuarioId);
    } catch (e) {
      return Response.json({ error: 'Forbidden: usuário não encontrado' }, { status: 403 });
    }
    if (!loginUsuario || !TIPOS_AUTORIZADOS.includes(loginUsuario.tipo)) {
      return Response.json({ error: 'Forbidden: sem permissão para editar folhas' }, { status: 403 });
    }

    // Constrói o payload apenas com os campos fornecidos.
    const updateData = {};
    if (campoRegistros && registros !== undefined) {
      updateData[campoRegistros] = registros;
    }
    if (registros_temperaturas_prensas !== undefined) updateData.registros_temperaturas_prensas = registros_temperaturas_prensas;
    if (data !== undefined) updateData.data = data;
    if (responsavel !== undefined) updateData.responsavel = responsavel;
    if (obs !== undefined) updateData.obs = obs;
    if (turno !== undefined) updateData.turno = turno;
    if (celulas_editadas !== undefined) updateData.celulas_editadas = celulas_editadas;
    if (editado_por !== undefined) updateData.editado_por = editado_por;

    if (Object.keys(updateData).length === 0) {
      return Response.json({ error: 'Nada para atualizar' }, { status: 400 });
    }

    // Service role: bypassa o RLS que bloqueia não-donos em folhas finalizadas.
    // A autorização já foi validada acima via LoginUsuario.tipo.
    const updated = await base44.asServiceRole.entities.FolhaQualidadeAcabamento.update(folhaId, updateData);
    return Response.json({ success: true, folha: updated });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}