import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { getLoginUsuarioComUsuario } from '../../shared/loginUsuarioAuth.ts';
import { registrarLogServidor } from '../../shared/logAtividade.ts';

// Finaliza uma folha de qualidade da laminação em nome do apontador/encarregado.
// O RLS da entidade só libera update para o criador da folha ou admin — quando a
// folha foi criada por outro colega (ex.: BENECK 2 criada pelo encarregado), o
// update direto do apontador falha (403) e a tela de assinatura congela no
// "certinho". Aqui a autorização é feita pelo VÍNCULO server-side do chamador
// (getLoginUsuarioComUsuario) e o update roda em service role.
// A assinatura NUNCA vem como URL pronta do cliente: chega em base64 e é
// guardada no armazenamento privado por esta função.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const {
      folhaId,
      loginUsuarioId,
      assinaturaDataUrl,
      registros,
      conferencia_laminas,
      nome_inspector,
      materiais_clientes,
      obs_geral,
    } = body || {};

    if (typeof folhaId !== 'string' || !folhaId) {
      return Response.json({ error: 'folhaId obrigatório' }, { status: 400 });
    }

    // Autoriza apenas o registro vinculado à identidade autenticada — o id
    // enviado pelo cliente só é aceito se estiver entre os vinculados.
    // Administrador da plataforma (IT Developer) também pode finalizar.
    const { login } = await getLoginUsuarioComUsuario(base44, loginUsuarioId);
    let loginAutorizado = login && login.ativo !== false ? login : null;

    // Exceção necessária: contas de APONTADOR que ainda não têm vínculo
    // (base44_user_id) — são os tablets que mantêm a sessão interna antiga e
    // nunca refizeram o login depois que o vínculo passou a ser gravado. Sem
    // isso o apontador recebia 403 e a folha continuava aberta mesmo após
    // assinar. A exceção só vale para registro SEM vínculo e do tipo 'usuario',
    // ou seja, conta já vinculada continua aceitando apenas o próprio dono.
    if (!loginAutorizado && typeof loginUsuarioId === 'string' && loginUsuarioId) {
      try {
        const registro = await base44.asServiceRole.entities.LoginUsuario.get(loginUsuarioId);
        if (registro && registro.ativo !== false && registro.tipo === 'usuario' && !registro.base44_user_id) {
          loginAutorizado = registro;
        }
      } catch (e) {
        loginAutorizado = null;
      }
    }

    if (user.role !== 'admin' && !loginAutorizado) {
      return Response.json({
        error: 'Sua sessão interna não está ligada a este acesso. Saia do sistema e entre novamente para finalizar a folha.'
      }, { status: 403 });
    }

    const updateData = { status: 'finalizada' };
    if (registros !== undefined) {
      if (!Array.isArray(registros)) return Response.json({ error: 'Registros inválidos' }, { status: 400 });
      updateData.registros = registros;
    }
    if (conferencia_laminas !== undefined) {
      if (!Array.isArray(conferencia_laminas)) return Response.json({ error: 'Conferência inválida' }, { status: 400 });
      updateData.conferencia_laminas = conferencia_laminas;
    }
    if (nome_inspector !== undefined) updateData.nome_inspector = String(nome_inspector || '');
    if (Array.isArray(materiais_clientes)) updateData.materiais_clientes = materiais_clientes;
    if (obs_geral !== undefined) updateData.obs_geral = String(obs_geral || '');

    if (assinaturaDataUrl != null && assinaturaDataUrl !== '') {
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

    // Service role: bypassa o RLS que bloqueia o apontador quando a folha não é dele.
    const updated = await base44.asServiceRole.entities.FolhaQualidadeLaminacao.update(folhaId, updateData);

    await registrarLogServidor(base44, {
      login: loginAutorizado,
      acao: 'finalizacao',
      entidade: 'FolhaQualidadeLaminacao',
      registroId: folhaId,
      setor: 'laminadora',
      resumo: 'Finalizou a folha de qualidade da laminação',
      campos: [
        { campo: 'Situação', valor: 'finalizada' },
        ...(Array.isArray(updateData.registros)
          ? [{ campo: 'Registros', valor: `${updateData.registros.length} linha(s)` }]
          : []),
        ...(updateData.nome_inspector ? [{ campo: 'Inspetor', valor: updateData.nome_inspector }] : []),
        ...(updateData.assinatura_url ? [{ campo: 'Assinatura', valor: 'registrada' }] : []),
      ],
    });

    return Response.json({ success: true, folha: updated });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}