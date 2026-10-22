import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { CAMPOS_ACABAMENTO } from '../../shared/acabamentoPdfDados.ts';
import { gerarPdfAcabamento } from '../../shared/gerarPdfAcabamento.ts';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Não autenticado.' }, { status: 401 });
    const { folhaId, dados } = await req.json();
    if (typeof folhaId !== 'string' || !folhaId) return Response.json({ error: 'Selecione a folha a exportar.' }, { status: 400 });
    // Mantém as permissões de leitura da folha, sem elevar o acesso a service role.
    const original = await base44.entities.FolhaQualidadeAcabamento.get(folhaId);
    if (!original) return Response.json({ error: 'Folha não encontrada.' }, { status: 404 });
    const campo = CAMPOS_ACABAMENTO[original.tipo];
    if (!campo) return Response.json({ error: 'Tipo de folha não suportado.' }, { status: 400 });
    if (dados != null && (typeof dados !== 'object' || Array.isArray(dados))) return Response.json({ error: 'Dados da folha inválidos.' }, { status: 400 });
    if (dados?.registros != null && !Array.isArray(dados.registros)) return Response.json({ error: 'Registros da folha inválidos.' }, { status: 400 });
    // Aceita a cópia atual do formulário, incluindo alterações ainda não salvas.
    // Tipo, data, assinatura e identidade vêm sempre da folha autorizada no banco.
    const folha = {
      ...original,
      responsavel: typeof dados?.responsavel === 'string' ? dados.responsavel : original.responsavel,
      obs: typeof dados?.obs === 'string' ? dados.obs : original.obs,
      [campo]: dados?.registros ?? original[campo] ?? [],
    };
    const result = await gerarPdfAcabamento(folha, base44);
    console.info('PDF de acabamento gerado', { tipo: folha.tipo, paginas: result.paginas, linhas: result.linhas });
    return Response.json(result);
  } catch (error) {
    console.error('Falha na geração do PDF de acabamento', error.message);
    return Response.json({ error: error.message || 'Não foi possível gerar o relatório. Nenhum arquivo foi enviado.' }, { status: 500 });
  }
}