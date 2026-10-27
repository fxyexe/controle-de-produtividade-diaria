import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { getLoginUsuarioDoChamador } from '../../shared/loginUsuarioAuth.ts';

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
      campoRegistros,
      registros,
      data,
      responsavel,
      obs,
      turno,
      celulas_editadas,
      editado_por,
      assinaturaDataUrl,
    } = body;

    if (!folhaId) {
      return Response.json({ error: 'folhaId obrigatório' }, { status: 400 });
    }
    // Autoriza pela SESSÃO INTERNA do chamador (loginUsuarioId, estabelecido no
    // login interno com senha — mesmo modelo do heartbeat de presença). O app
    // usa logins internos próprios e vários funcionários compartilham a mesma
    // identidade da plataforma, então o vínculo base44_user_id é ambíguo e
    // deixava encarregados legítimos bloqueados (403) no Arquivo Morto.
    let loginUsuario = null;
    if (body.loginUsuarioId) {
      try {
        loginUsuario = await base44.asServiceRole.entities.LoginUsuario.get(body.loginUsuarioId);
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

    // Constrói o payload apenas com os campos fornecidos.
    const updateData = {};
    if (campoRegistros && registros !== undefined) {
      updateData[campoRegistros] = registros;
    }
    if (data !== undefined) updateData.data = data;
    if (responsavel !== undefined) updateData.responsavel = responsavel;
    if (obs !== undefined) updateData.obs = obs;
    if (turno !== undefined) updateData.turno = turno;
    if (celulas_editadas !== undefined) updateData.celulas_editadas = celulas_editadas;
    if (editado_por !== undefined) updateData.editado_por = editado_por;

    // Assinatura de folha já finalizada (Arquivo Morto sem assinatura).
    if (assinaturaDataUrl !== undefined && assinaturaDataUrl !== null) {
      if (typeof assinaturaDataUrl !== 'string'
        || assinaturaDataUrl.length > 2000000
        || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(assinaturaDataUrl)) {
        return Response.json({ error: 'Assinatura inválida. Assine novamente.' }, { status: 400 });
      }
      const bytes = Uint8Array.from(atob(assinaturaDataUrl.split(',')[1]), c => c.charCodeAt(0));
      const file = new File([bytes], `assinatura_${folhaId}.png`, { type: 'image/png' });
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      if (!file_uri) return Response.json({ error: 'O armazenamento não confirmou o recebimento da assinatura.' }, { status: 502 });
      updateData.assinatura_url = file_uri;
    }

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