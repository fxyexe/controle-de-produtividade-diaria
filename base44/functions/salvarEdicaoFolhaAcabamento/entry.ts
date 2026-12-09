import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { getLoginUsuarioDoChamador } from '../../shared/loginUsuarioAuth.ts';
import { CAMPOS_ACABAMENTO } from '../../shared/acabamentoPdfDados.ts';
import { registrarLogServidor } from '../../shared/logAtividade.ts';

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
    // Autoriza pelo VÍNCULO server-side (base44_user_id) entre a identidade
    // autenticada e o LoginUsuario. O id enviado pelo cliente só é aceito se
    // estiver entre os registros vinculados — aceitá-lo cegamente permitia
    // impersonar encarregados.
    const loginUsuario = await getLoginUsuarioDoChamador(base44, body.loginUsuarioId);
    if (!loginUsuario || loginUsuario.ativo === false || !TIPOS_AUTORIZADOS.includes(loginUsuario.tipo)) {
      return Response.json({ error: 'Forbidden: sem permissão para editar folhas' }, { status: 403 });
    }

    // Constrói o payload apenas com os campos fornecidos.
    const updateData = {};
    if (campoRegistros && registros !== undefined) {
      // O nome do campo não pode vir arbitrário do cliente: só os campos de
      // registros conhecidos são gravados (antes dava para reescrever
      // status/assinatura_url via service role).
      if (!Object.values(CAMPOS_ACABAMENTO).includes(campoRegistros)) {
        return Response.json({ error: 'Campo de registros inválido' }, { status: 400 });
      }
      if (!Array.isArray(registros)) {
        return Response.json({ error: 'Registros inválidos' }, { status: 400 });
      }
      updateData[campoRegistros] = registros;
    }
    if (data !== undefined) updateData.data = data;
    if (responsavel !== undefined) updateData.responsavel = responsavel;
    if (obs !== undefined) updateData.obs = obs;
    if (turno !== undefined) updateData.turno = turno === 'noite' ? 'noite' : 'dia';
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
      updateData.assinatura_registrada = true;
    }

    if (Object.keys(updateData).length === 0) {
      return Response.json({ error: 'Nada para atualizar' }, { status: 400 });
    }

    // Service role: bypassa o RLS que bloqueia não-donos em folhas finalizadas.
    // A autorização já foi validada acima via LoginUsuario.tipo.
    const updated = await base44.asServiceRole.entities.FolhaQualidadeAcabamento.update(folhaId, updateData);

    await registrarLogServidor(base44, {
      login: loginUsuario,
      acao: 'edicao',
      entidade: 'FolhaQualidadeAcabamento',
      registroId: folhaId,
      setor: 'acabamento',
      resumo: 'Editou a folha de qualidade do acabamento',
      campos: [
        ...(updateData.responsavel ? [{ campo: 'Responsável', valor: updateData.responsavel }] : []),
        ...(updateData.obs ? [{ campo: 'Observação', valor: updateData.obs }] : []),
        ...(updateData.assinatura_url ? [{ campo: 'Assinatura', valor: 'registrada' }] : []),
        ...(Array.isArray(updateData.celulas_editadas)
          ? [{ campo: 'Células editadas', valor: String(updateData.celulas_editadas.length) }]
          : []),
      ],
    });

    return Response.json({ success: true, folha: updated });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}