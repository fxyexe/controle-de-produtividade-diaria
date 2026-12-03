import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { getLoginUsuarioComUsuario, ehITDeveloperDoChamador } from '../../shared/loginUsuarioAuth.ts';
import { CAMPOS_ACABAMENTO } from '../../shared/acabamentoPdfDados.ts';
import { registrarLogServidor } from '../../shared/logAtividade.ts';

export default async function(req) {
  let etapa = 'validar acesso';
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Não autenticado. Entre novamente.' }, { status: 401 });
    const { folhaId, dados, assinaturaDataUrl, usarAssinaturaPadrao, loginUsuarioId } = await req.json();
    if (typeof folhaId !== 'string' || !folhaId) return Response.json({ error: 'Selecione uma folha.' }, { status: 400 });
    // Autoriza pelo registro do PRÓPRIO chamador: o id enviado pelo cliente só
    // é aceito se estiver entre os LoginUsuario vinculados à identidade
    // autenticada. Antes o id era ignorado e a função usava o primeiro vínculo
    // da sessão — em tablet compartilhado isso caía na conta do Secador e
    // bloqueava (403) o fechamento das folhas do Acabamento.
    const { login } = await getLoginUsuarioComUsuario(base44, loginUsuarioId);
    // A resolução vinculada devolve, na falta do registro pedido, o PRIMEIRO
    // vínculo da identidade — em tablet compartilhado isso é a conta do Secador,
    // que bloqueava o Acabamento. Aqui só vale o registro pedido; sem ele, cai
    // no tratamento abaixo (conta interna ainda sem vínculo).
    const registroDoChamador = !!login && (!loginUsuarioId || login.id === loginUsuarioId);
    let loginAutorizado = registroDoChamador && login.ativo !== false ? login : null;

    // Tablets com sessão interna antiga: conta de APONTADOR que ainda não tem
    // vínculo (base44_user_id) porque nunca refez o login interno depois que o
    // vínculo passou a ser gravado. Só vale para registro SEM vínculo e do tipo
    // 'usuario' — conta já vinculada continua aceitando apenas o próprio dono.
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

    if (user.role !== 'admin') {
      const permitido = !!loginAutorizado && (
        loginAutorizado.tipo === 'admin'
        || loginAutorizado.tipo === 'encarregado_qualidade'
        || loginAutorizado.tipo === 'encarregado_producao'
        || loginAutorizado.setores_permitidos?.includes('acabamento')
      );
      if (!permitido) {
        return Response.json({ error: 'Sua sessão interna não está ligada a este acesso. Saia do sistema e entre novamente para finalizar a folha.' }, { status: 403 });
      }
    }
    let folha = null;
    try {
      folha = await base44.entities.FolhaQualidadeAcabamento.get(folhaId);
    } catch (e) {
      folha = null;
    }
    if (!folha) return Response.json({ error: 'Esta folha não existe mais. Atualize a página e selecione outra folha.' }, { status: 404 });
    if (folha.status === 'finalizada') return Response.json({ success: true, folha });
    // A assinatura padrão é exclusiva do IT Developer. Autoriza pelo vínculo
    // server-side (nunca por id enviado pelo cliente).
    if (usarAssinaturaPadrao) {
      const itDev = await ehITDeveloperDoChamador(base44, user);
      if (!itDev) {
        return Response.json({ error: 'Apenas o IT Developer pode usar a assinatura padrão.' }, { status: 403 });
      }
    }
    // A assinatura do responsável é obrigatória para finalizar a folha.
    const temAssinatura = !!usarAssinaturaPadrao
      || (typeof assinaturaDataUrl === 'string' && !!assinaturaDataUrl)
      || !!folha.assinatura_url;
    if (!temAssinatura) {
      return Response.json({ error: 'A assinatura do responsável é obrigatória para finalizar a folha.' }, { status: 400 });
    }
    const campo = CAMPOS_ACABAMENTO[folha.tipo];
    if (!campo || !dados || !Array.isArray(dados[campo])) return Response.json({ error: 'Registros da folha inválidos.' }, { status: 400 });
    const updateData = {
      responsavel: typeof dados.responsavel === 'string' ? dados.responsavel : folha.responsavel,
      obs: typeof dados.obs === 'string' ? dados.obs : folha.obs,
      [campo]: dados[campo],
      turno: dados.turno === 'noite' ? 'noite' : 'dia',
      status: 'finalizada',
    };
    if (assinaturaDataUrl != null) {
      if (typeof assinaturaDataUrl !== 'string' || assinaturaDataUrl.length > 2000000 || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(assinaturaDataUrl)) {
        return Response.json({ error: 'Assinatura inválida. Assine novamente.' }, { status: 400 });
      }
      etapa = 'salvar a assinatura';
      const bytes = Uint8Array.from(atob(assinaturaDataUrl.split(',')[1]), c => c.charCodeAt(0));
      const file = new File([bytes], `assinatura_${folhaId}.png`, { type: 'image/png' });
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      if (!file_uri) throw new Error('O armazenamento não confirmou o recebimento da assinatura.');
      updateData.assinatura_url = file_uri;
    }
    if (usarAssinaturaPadrao) {
      const configs = await base44.asServiceRole.entities.ConfigSistema.list();
      const padrao = configs?.[0]?.assinatura_padrao_url;
      if (!padrao) return Response.json({ error: 'Nenhuma assinatura padrão cadastrada.' }, { status: 400 });
      updateData.assinatura_url = padrao;
    }
    etapa = 'finalizar a folha';
    const updated = await base44.asServiceRole.entities.FolhaQualidadeAcabamento.update(folhaId, updateData);
    if (updated?.status !== 'finalizada') throw new Error('A alteração de status não foi confirmada.');

    // A folha já está finalizada neste ponto: falha de auditoria não pode
    // devolver erro para a tela (a pessoa tentaria finalizar de novo).
    try {
      await registrarLogServidor(base44, {
        login: loginAutorizado,
        acao: 'finalizacao',
        entidade: 'FolhaQualidadeAcabamento',
        registroId: folhaId,
        setor: 'acabamento',
        resumo: 'Finalizou a folha de qualidade do acabamento',
        campos: [
          { campo: 'Situação', valor: 'finalizada' },
          { campo: 'Turno', valor: updateData.turno },
          ...(updateData.responsavel ? [{ campo: 'Responsável', valor: updateData.responsavel }] : []),
          ...(Array.isArray(updateData[campo])
            ? [{ campo: 'Registros', valor: `${updateData[campo].length} linha(s)` }]
            : []),
          ...(updateData.assinatura_url ? [{ campo: 'Assinatura', valor: 'registrada' }] : []),
        ],
      });
    } catch (e) {
      console.error('Falha ao registrar o log da finalização do Acabamento', e.message);
    }

    return Response.json({ success: true, folha: updated });
  } catch (error) {
    console.error('Falha na finalização do Acabamento', { etapa, erro: error.message });
    if (/traffic volume|rate limit|too many requests/i.test(error.message || '')) {
      return Response.json({
        error: 'O sistema está com muito acesso agora e o limite de leitura de dados foi atingido por alguns instantes. Aguarde um minuto e toque em Confirmar novamente — a folha continua aberta e nada foi perdido.',
      }, { status: 429 });
    }
    if (error.message?.includes('limit of integrations')) {
      return Response.json({
        error: 'Os créditos de integração do aplicativo se esgotaram e bloquearam o salvamento da assinatura. A folha continua aberta, sem apagar seus dados. O administrador precisa verificar Plano e faturamento.',
      }, { status: 429 });
    }
    return Response.json({ error: `Não foi possível ${etapa}: ${error.message}` }, { status: 500 });
  }
}