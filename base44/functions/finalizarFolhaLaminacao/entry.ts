import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { getLoginUsuarioDoChamador } from '../../shared/loginUsuarioAuth.ts';

// Finaliza uma folha de qualidade da laminação em nome do apontador/encarregado.
// O RLS da entidade só libera update para o criador da folha ou admin — quando a
// folha foi criada por outro colega (ex.: BENECK 2 criada pelo encarregado), o
// update direto do apontador falha (403) e a tela de assinatura congela no
// "certinho". Aqui a autorização é feita pela sessão interna (LoginUsuario,
// mesmo modelo do heartbeat de presença) e o update roda em service role.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const {
      folhaId,
      loginUsuarioId,
      assinatura_url,
      registros,
      conferencia_laminas,
      nome_inspector,
      materiais_clientes,
      obs_geral,
    } = body || {};

    if (!folhaId) return Response.json({ error: 'folhaId obrigatório' }, { status: 400 });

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
    if (!loginUsuario || loginUsuario.ativo === false) {
      return Response.json({ error: 'Forbidden: usuário inativo ou desconhecido' }, { status: 403 });
    }

    const updateData = { status: 'finalizada' };
    if (assinatura_url) updateData.assinatura_url = assinatura_url;
    if (registros !== undefined) updateData.registros = registros;
    if (conferencia_laminas !== undefined) updateData.conferencia_laminas = conferencia_laminas;
    if (nome_inspector !== undefined) updateData.nome_inspector = nome_inspector;
    if (materiais_clientes !== undefined) updateData.materiais_clientes = materiais_clientes;
    if (obs_geral !== undefined) updateData.obs_geral = obs_geral;

    // Service role: bypassa o RLS que bloqueia o apontador quando a folha não é dele.
    const updated = await base44.asServiceRole.entities.FolhaQualidadeLaminacao.update(folhaId, updateData);
    return Response.json({ success: true, folha: updated });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}