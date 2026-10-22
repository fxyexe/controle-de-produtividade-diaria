import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { getLoginUsuarioDoChamador } from '../../shared/loginUsuarioAuth.ts';

// Finaliza uma folha de qualidade do Acabamento em nome do apontador/encarregado.
// O RLS da entidade só libera update para o criador da folha ou admin — quando a
// folha foi criada por outro colega, o update direto falha (403) e a tela de
// assinatura congela no "certinho". Aqui a autorização é feita pela sessão
// interna (LoginUsuario, mesmo modelo do finalizarFolhaLaminacao) e o update roda
// em service role.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { folhaId, loginUsuarioId, dados } = body || {};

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

    const updateData = { ...(dados || {}) };
    updateData.status = 'finalizada';

    // Service role: bypassa o RLS que bloqueia o apontador quando a folha não é dele.
    const updated = await base44.asServiceRole.entities.FolhaQualidadeAcabamento.update(folhaId, updateData);
    return Response.json({ success: true, folha: updated });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}