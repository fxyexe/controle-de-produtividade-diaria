import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { getLoginUsuarioDoChamador } from '../../shared/loginUsuarioAuth.ts';

// Tipos autorizados a editar folhas de qualidade da laminação (inclusive
// finalizadas — Arquivo Morto). O RLS da entidade só libera update para o
// criador ou admin, o que bloqueia os encarregados (role Base44 'user').
// Aqui a autorização é feita via LoginUsuario.tipo (service role), e o
// update roda em service role para bypassar o RLS — já checado o tipo.
const TIPOS_AUTORIZADOS = ['admin', 'encarregado_qualidade'];

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const {
      folhaId,
      loginUsuarioId,
      registros,
      conferencia_laminas,
      nome_inspector,
      materiais_clientes,
      editado_por,
      celulas_editadas,
    } = body;

    if (!folhaId) return Response.json({ error: 'folhaId obrigatório' }, { status: 400 });
    // Autoriza pela SESSÃO INTERNA do chamador (loginUsuarioId, estabelecido no
    // login interno com senha — mesmo modelo do heartbeat de presença). O app
    // usa logins internos próprios e vários funcionários compartilham a mesma
    // identidade da plataforma, então o vínculo base44_user_id é ambíguo e
    // deixava encarregados legítimos bloqueados (403) no Arquivo Morto.
    let loginUsuario = null;
    if (loginUsuarioId) {
      try {
        loginUsuario = await base44.asServiceRole.entities.LoginUsuario.get(loginUsuarioId);
      } catch (e) {
        loginUsuario = null;
      }
    }
    if (!loginUsuario) {
      loginUsuario = await getLoginUsuarioDoChamador(base44);
    }
    if (!loginUsuario || loginUsuario.ativo === false || !TIPOS_AUTORIZADOS.includes(loginUsuario.tipo)) {
      return Response.json({ error: 'Forbidden: sem permissão para editar folhas' }, { status: 403 });
    }

    const updateData = {};
    if (registros !== undefined) updateData.registros = registros;
    if (conferencia_laminas !== undefined) updateData.conferencia_laminas = conferencia_laminas;
    if (nome_inspector !== undefined) updateData.nome_inspector = nome_inspector;
    if (materiais_clientes !== undefined) updateData.materiais_clientes = materiais_clientes;
    if (editado_por !== undefined) updateData.editado_por = editado_por;
    if (celulas_editadas !== undefined) updateData.celulas_editadas = celulas_editadas;

    if (Object.keys(updateData).length === 0) {
      return Response.json({ error: 'Nada para atualizar' }, { status: 400 });
    }

    // Service role: bypassa o RLS que bloqueia não-donos em folhas finalizadas.
    const updated = await base44.asServiceRole.entities.FolhaQualidadeLaminacao.update(folhaId, updateData);
    return Response.json({ success: true, folha: updated });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}