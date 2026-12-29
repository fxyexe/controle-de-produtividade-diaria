import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Devolve um link assinado (curto) para a imagem de assinatura de uma folha.
// O arquivo é privado e o campo não é exposto na leitura do registro: o link é
// gerado aqui, no servidor, para qualquer usuário autenticado do aplicativo.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Não autenticado. Entre novamente.' }, { status: 401 });

    const { entidade, id } = await req.json();

    let arquivo = '';
    if (entidade === 'padrao') {
      const configs = await base44.asServiceRole.entities.ConfigSistema.list();
      // Pode existir mais de um registro de configuração: usa o que tem a assinatura
      arquivo = configs.find((c) => c.assinatura_padrao_url)?.assinatura_padrao_url || '';
    } else if (entidade === 'acabamento') {
      if (!id) return Response.json({ error: 'Folha não informada.' }, { status: 400 });
      const folha = await base44.asServiceRole.entities.FolhaQualidadeAcabamento.get(id);
      arquivo = folha?.assinatura_url || '';
    } else if (entidade === 'laminacao') {
      if (!id) return Response.json({ error: 'Folha não informada.' }, { status: 400 });
      const folha = await base44.asServiceRole.entities.FolhaQualidadeLaminacao.get(id);
      arquivo = folha?.assinatura_url || '';
    } else if (entidade === 'colagem') {
      if (!id) return Response.json({ error: 'Folha não informada.' }, { status: 400 });
      const folha = await base44.asServiceRole.entities.FolhaGramatura.get(id);
      arquivo = folha?.assinatura_url || '';
    } else if (entidade === 'secador') {
      if (!id) return Response.json({ error: 'Folha não informada.' }, { status: 400 });
      const folha = await base44.asServiceRole.entities.FolhaQualidadeSecador.get(id);
      arquivo = folha?.assinatura_url || '';
    } else {
      return Response.json({ error: 'Tipo de assinatura inválido.' }, { status: 400 });
    }

    if (!arquivo) return Response.json({ url: '' });
    if (/^https:\/\//.test(arquivo)) return Response.json({ url: arquivo });

    const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: arquivo, expires_in: 300 });
    return Response.json({ url: signed_url || '' });
  } catch (error) {
    console.error('Falha ao abrir a assinatura', error.message);
    return Response.json({ error: 'Não foi possível carregar a assinatura.' }, { status: 500 });
  }
}