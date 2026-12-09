import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { resolverLoginAutorizado } from '../../shared/loginUsuarioAuth.ts';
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
      sessaoToken,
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

    // A conta interna é resolvida no servidor: pela credencial da sessão interna
    // (sessaoToken) ou pelo vínculo (base44_user_id) com a identidade
    // autenticada. O id enviado pelo cliente, sozinho, nunca autoriza.
    const { login: loginAutorizado } = await resolverLoginAutorizado(base44, {
      loginUsuarioId,
      sessaoToken,
      setor: 'laminadora',
    });

    if (user.role !== 'admin') {
      const permitido = !!loginAutorizado && (
        loginAutorizado.tipo === 'admin'
        || loginAutorizado.tipo === 'encarregado_qualidade'
        || loginAutorizado.tipo === 'encarregado_producao'
        || loginAutorizado.setores_permitidos?.includes('laminadora')
      );
      if (!permitido) {
        return Response.json({
          error: 'Sua sessão interna não está ligada a este acesso. Saia do sistema e entre novamente para finalizar a folha.'
        }, { status: 403 });
      }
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