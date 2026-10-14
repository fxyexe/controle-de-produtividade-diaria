import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { gerarPdfProdutividade } from '../../shared/gerarPdfProdutividade.ts';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Não autenticado.' }, { status: 401 });
    const { folhaId, dados } = await req.json();
    if (typeof folhaId !== 'string' || !folhaId) return Response.json({ error: 'Selecione a folha a exportar.' }, { status: 400 });
    // Mantém as permissões de leitura da folha, sem elevar o acesso a service role.
    const original = await base44.entities.FolhaProdutividade.get(folhaId);
    if (!original) return Response.json({ error: 'Folha não encontrada.' }, { status: 404 });
    if (dados != null && (typeof dados !== 'object' || Array.isArray(dados))) return Response.json({ error: 'Dados da folha inválidos.' }, { status: 400 });
    // Aceita a cópia atual do formulário, incluindo alterações ainda não salvas.
    // Data, número e identidade vêm sempre da folha autorizada no banco.
    const folha = {
      ...original,
      descricao: typeof dados?.descricao === 'string' ? dados.descricao : original.descricao,
      qualidade: typeof dados?.qualidade === 'string' ? dados.qualidade : original.qualidade,
      contrato: typeof dados?.contrato === 'string' ? dados.contrato : original.contrato,
      capa: typeof dados?.capa === 'string' ? dados.capa : original.capa,
      retalho: typeof dados?.retalho === 'string' ? dados.retalho : original.retalho,
      observacoes: typeof dados?.observacoes === 'string' ? dados.observacoes : original.observacoes,
      equipes: Array.isArray(dados?.equipes) ? dados.equipes : original.equipes,
      producao: Array.isArray(dados?.producao) ? dados.producao : original.producao,
      totalM3Mesclado: dados?.totalM3Mesclado ?? original.totalM3Mesclado,
    };
    const result = await gerarPdfProdutividade(folha);
    console.info('PDF de produção gerado', { folha: folha.numero_folha, paginas: result.paginas, linhas: result.linhas });
    return Response.json(result);
  } catch (error) {
    console.error('Falha na geração do PDF de produção', error.message);
    return Response.json({ error: error.message || 'Não foi possível gerar o relatório. Nenhum arquivo foi enviado.' }, { status: 500 });
  }
}