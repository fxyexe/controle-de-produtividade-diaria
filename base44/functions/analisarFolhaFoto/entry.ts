import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Leitura da folha de produção fotografada (importação por foto do Acabamento).
// A chamada de IA fica no servidor; o cliente envia apenas o arquivo já enviado.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Não autenticado. Entre novamente.' }, { status: 401 });

    const { file_url } = await req.json();
    if (typeof file_url !== 'string' || !/^https:\/\//.test(file_url)) {
      return Response.json({ error: 'Imagem inválida.' }, { status: 400 });
    }

    const resultado = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: `Analise esta imagem de uma folha de produção de madeira compensada/plywood e extraia:

1. NÚMERO DA SEMANA: Procure no topo da folha o número da semana (ex: "Semana 8", "Semana 09"). Extraia apenas o número.

2. PERÍODO DA SEMANA: Procure no topo da folha o texto da semana (ex: "Semana 08 (16/02 – 20/02)"). Extraia a data de início e fim no formato DD/MM.

3. DATAS INDIVIDUAIS na coluna "Data" (ÚLTIMA COLUNA À DIREITA):
   CRÍTICO: Para cada linha de pedido, SEMPRE extraia a data da última coluna à direita.

   REGRA DE RECONHECIMENTO DE TEXTO:
   - Primeiro, identifique a data no formato DD/MM, DD.MM, ou DD-MM
   - Depois, OLHE ATENTAMENTE ao lado direito ou embaixo da data
   - Procure por QUALQUER palavra manuscrita que comece com "P" (maiúsculo ou minúsculo)
   - Exemplos: "Paranaguá", "Paranagua", "PNG", "Parana", "P", "p", ou qualquer variação
   - Se encontrar QUALQUER texto começando com P: adicione " PNG" após a data
   - Se NÃO encontrar texto com P: deixe apenas a data

   FORMATO FINAL:
   - COM anotação P: "04/03 PNG", "25/02 PNG", "18/03 PNG"
   - SEM anotação: "04/03", "25/02", "18/03"

   NUNCA deixe o campo data vazio - SEMPRE extraia ao menos a data numérica

4. DADOS DOS PEDIDOS: Para cada linha de pedido, extraia os seguintes campos (quando disponíveis):
   - Cliente
   - Pedido/OP
   - Qualidade
   - Espessura
   - Camadas
   - Ch/Cx (chapas por caixa)
   - N.Cx (número de caixas)
   - T.Chapa (total de chapas)
   - Cx/Container
   - N.Container
   - Dimensão (ex: 2440x1220mm)
   - Observações

   IMPORTANTE: Se algum campo estiver vazio ou ilegível em uma linha, deixe-o como null ou string vazia, mas SEMPRE extraia os outros campos disponíveis. NÃO ignore o pedido inteiro por causa de um campo faltando.

Extraia TODOS os pedidos visíveis na folha.`,
      file_urls: [file_url],
      response_json_schema: {
        type: 'object',
        properties: {
          numero_semana: { type: 'number', description: 'Número da semana extraído do topo' },
          data_inicio: { type: 'string', description: 'Data de início da semana no formato DD/MM' },
          data_fim: { type: 'string', description: 'Data de fim da semana no formato DD/MM' },
          pedidos: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                data: { type: 'string', description: 'Data no formato DD/MM PNG (se houver anotação com P) ou DD/MM (sem anotação)' },
                cliente: { type: 'string' },
                pedido: { type: 'string' },
                qualidade: { type: 'string' },
                dimensao: { type: 'string' },
                espessura: { type: 'number' },
                camadas: { type: 'number' },
                ch_cx: { type: 'number' },
                n_cx: { type: 'number' },
                t_chapa: { type: 'number' },
                cx_por_container: { type: 'number' },
                n_container: { type: 'string' },
                observacoes: { type: 'string' },
              },
            },
          },
        },
      },
    });

    return Response.json({ resultado });
  } catch (error) {
    console.error('Falha ao analisar a foto da folha', error.message);
    if (error.message?.includes('limit of integrations')) {
      return Response.json({
        error: 'Os créditos de integração do aplicativo se esgotaram. O administrador precisa verificar Plano e faturamento.',
      }, { status: 429 });
    }
    return Response.json({ error: `Não foi possível analisar a imagem: ${error.message}` }, { status: 500 });
  }
}