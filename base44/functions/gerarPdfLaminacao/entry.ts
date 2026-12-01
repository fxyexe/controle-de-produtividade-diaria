import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { gerarPdfLaminacao } from '../../shared/gerarPdfLaminacao.ts';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Não autenticado.' }, { status: 401 });
    const { folhaId, dados } = await req.json();
    if (typeof folhaId !== 'string' || !folhaId) return Response.json({ error: 'Selecione a folha a exportar.' }, { status: 400 });
    // Mantém as permissões de leitura da folha, sem elevar o acesso a service role.
    const original = await base44.entities.FolhaQualidadeLaminacao.get(folhaId);
    if (!original) return Response.json({ error: 'Folha não encontrada.' }, { status: 404 });
    if (dados != null && (typeof dados !== 'object' || Array.isArray(dados))) return Response.json({ error: 'Dados da folha inválidos.' }, { status: 400 });
    // Aceita a cópia atual do formulário, incluindo alterações ainda não salvas.
    // Torno, data, assinatura e identidade vêm sempre da folha autorizada no banco.
    const folha = {
      ...original,
      nome_inspector: typeof dados?.nome_inspector === 'string' ? dados.nome_inspector : original.nome_inspector,
      obs_geral: typeof dados?.obs_geral === 'string' ? dados.obs_geral : original.obs_geral,
      materiais_clientes: Array.isArray(dados?.materiais_clientes) ? dados.materiais_clientes : original.materiais_clientes,
      registros: Array.isArray(dados?.registros) ? dados.registros : original.registros,
      conferencia_laminas: Array.isArray(dados?.conferencia_laminas) ? dados.conferencia_laminas : original.conferencia_laminas,
    };
    const result = await gerarPdfLaminacao(folha, base44);
    console.info('PDF de laminação gerado', { torno: folha.torno, paginas: result.paginas, linhas: result.linhas });
    return Response.json(result);
  } catch (error) {
    console.error('Falha na geração do PDF de laminação', error.message);
    return Response.json({ error: error.message || 'Não foi possível gerar o relatório. Nenhum arquivo foi enviado.' }, { status: 500 });
  }
}