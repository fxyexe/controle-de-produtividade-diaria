import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { resolverLoginAutorizado } from '../../shared/loginUsuarioAuth.ts';
import { registrarLogServidor } from '../../shared/logAtividade.ts';

// Finaliza a folha do Controle de Cola (Relatório Gramatura): grava a assinatura
// do responsável em arquivo privado, salva todos os lançamentos e marca a folha
// como finalizada — ela então sai do Controle de Cola e aparece no Arquivo Morto.
export default async function (req) {
  let etapa = 'validar acesso';
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Não autenticado. Entre novamente.' }, { status: 401 });

    const { folhaId, dados, assinaturaDataUrl, loginUsuarioId, sessaoToken } = await req.json().catch(() => ({}));

    const { login: loginAutorizado } = await resolverLoginAutorizado(base44, {
      loginUsuarioId,
      sessaoToken,
      setor: 'colagem',
    });

    if (user.role !== 'admin') {
      const permitido = !!loginAutorizado && (
        loginAutorizado.tipo === 'admin'
        || loginAutorizado.tipo === 'encarregado_qualidade'
        || loginAutorizado.tipo === 'encarregado_producao'
        || loginAutorizado.setores_permitidos?.includes('colagem')
      );
      if (!permitido) {
        return Response.json({ error: 'Sua sessão interna não está ligada a este acesso. Saia do sistema e entre novamente para finalizar a folha.' }, { status: 403 });
      }
    }

    // A assinatura do responsável é obrigatória para finalizar a folha.
    if (typeof assinaturaDataUrl !== 'string' || !assinaturaDataUrl) {
      return Response.json({ error: 'A assinatura do responsável é obrigatória para finalizar a folha.' }, { status: 400 });
    }
    if (assinaturaDataUrl.length > 2000000 || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(assinaturaDataUrl)) {
      return Response.json({ error: 'Assinatura inválida. Assine novamente.' }, { status: 400 });
    }
    if (!dados || !Array.isArray(dados.blocos)) {
      return Response.json({ error: 'Lançamentos da folha inválidos.' }, { status: 400 });
    }

    let folha = null;
    const veioDoId = typeof folhaId === 'string' && !!folhaId;
    if (veioDoId) {
      folha = await base44.asServiceRole.entities.FolhaGramatura
        .get(folhaId)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!folha) return Response.json({ error: 'Esta folha não existe mais. Atualize a página e preencha novamente.' }, { status: 404 });
    }

    // O aparelho pode estar com a folha ainda sem id (aberta antes de outro
    // usuário salvá-la): finaliza a folha do mesmo dia/turno em vez de criar uma
    // segunda folha e deixar a original em andamento, editável.
    if (!folha) {
      const dia = typeof dados.data === 'string' ? dados.data : null;
      const turnoFinal = dados.turno === 'noite' ? 'noite' : 'dia';
      if (dia) {
        const achadas = await base44.asServiceRole.entities.FolhaGramatura.filter({ data: dia, turno: turnoFinal });
        const lista = Array.isArray(achadas) ? achadas : achadas?.items || [];
        const emAndamento = lista.filter((f) => f.status !== 'finalizada');
        const candidatas = emAndamento.length ? emAndamento : lista;
        candidatas.sort((x, y) => String(y.updated_date || '').localeCompare(String(x.updated_date || '')));
        folha = candidatas[0] || null;
      }
    }

    etapa = 'salvar a assinatura';
    const bytes = Uint8Array.from(atob(assinaturaDataUrl.split(',')[1]), (c) => c.charCodeAt(0));
    const file = new File([bytes], `assinatura_gramatura_${Date.now()}.png`, { type: 'image/png' });
    const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
    if (!file_uri) throw new Error('O armazenamento não confirmou o recebimento da assinatura.');

    // Aparelho que não tinha a folha carregada: preserva o que já estava lançado.
    const temLancamento = (lista) => (Array.isArray(lista) ? lista : []).some((bl) =>
      (bl?.itens || []).some((i) => i && (i.produto || i.cliente || i.pedido || i.bitola || i.gramatura_1 || i.gramatura_2))
    );
    const preservar = !veioDoId && !!folha;

    const dadosFolha = {
      data: typeof dados.data === 'string' ? dados.data : folha?.data,
      turno: dados.turno === 'noite' ? 'noite' : 'dia',
      responsavel: preservar && !dados.responsavel
        ? (folha.responsavel || '')
        : (typeof dados.responsavel === 'string' ? dados.responsavel : (folha?.responsavel || '')),
      blocos: preservar && !temLancamento(dados.blocos) ? (folha.blocos || []) : dados.blocos,
      composicoes: Array.isArray(dados.composicoes) ? dados.composicoes : (folha?.composicoes || []),
      obs: preservar && !dados.obs ? (folha.obs || '') : (typeof dados.obs === 'string' ? dados.obs : (folha?.obs || '')),
      status: 'finalizada',
      assinatura_url: file_uri,
      assinatura_registrada: true,
    };

    etapa = 'finalizar a folha';
    const salva = folha
      ? await base44.asServiceRole.entities.FolhaGramatura.update(folha.id, dadosFolha)
      : await base44.asServiceRole.entities.FolhaGramatura.create(dadosFolha);
    if (salva?.status !== 'finalizada') throw new Error('A alteração de status não foi confirmada.');

    // A folha já está finalizada: falha de auditoria não pode devolver erro à tela.
    try {
      await registrarLogServidor(base44, {
        login: loginAutorizado,
        acao: 'finalizacao',
        entidade: 'FolhaGramatura',
        registroId: salva.id,
        setor: 'colagem',
        resumo: 'Finalizou a folha do Controle de Cola',
        campos: [
          { campo: 'Situação', valor: 'finalizada' },
          { campo: 'Turno', valor: dadosFolha.turno },
          ...(dadosFolha.responsavel ? [{ campo: 'Responsável', valor: dadosFolha.responsavel }] : []),
          { campo: 'Assinatura', valor: 'registrada' },
        ],
      });
    } catch (e) {
      console.error('Falha ao registrar o log da finalização do Controle de Cola', e.message);
    }

    return Response.json({ success: true, folha: salva });
  } catch (error) {
    console.error('Falha na finalização do Controle de Cola', { etapa, erro: error.message });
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