// Modelo do relatório de Controle de Produção (Colagem), montado a partir
// dos dados da folha — nenhuma informação depende da tela.
export const LOGO_PRODUTIVIDADE = 'https://media.base44.com/images/public/6932e02052a59cfe50d4ca00/a12e97d1f_brasnile.jpg';

const cell = (text, rowSpan = 1, colSpan = 1, fill = null) => ({ text: text == null ? '' : String(text), rowSpan, colSpan, fill });
const valor = v => (v === 0 || v === null || v === undefined || v === '') ? '' : String(v);
const numero = (v, casas = 2) => (v === null || v === undefined || v === '' || Number(v) === 0) ? '' : Number(v).toFixed(casas);

export function documentoProdutividade() {
  return { titulo: 'PRODUTIVIDADE DAS EQUIPES POR HORA', codigo: 'RP-03', revisao: '01', aprovado: 'Mario' };
}

function equipesDaFolha(folha) {
  return (Array.isArray(folha.equipes) ? folha.equipes : []).filter(e => e && e.numero != null && e.numero !== '');
}

function totalPorEquipe(producao, numeroEquipe) {
  return producao.reduce((soma, linha) => soma + (Number(linha[`equipe${numeroEquipe}`]) || 0), 0);
}

export function tabelaMaterialProdutividade(folha) {
  const equipes = equipesDaFolha(folha);
  const producao = Array.isArray(folha.producao) ? folha.producao : [];
  const m3 = folha.totalM3Mesclado?.porEquipe || {};
  const capa = folha.totalM3Mesclado?.capaPorEquipe || {};
  const rt = folha.totalM3Mesclado?.rtPorEquipe || {};
  const temM3 = Object.keys(m3).length > 0;
  const head = [[
    cell('EQUIPE'), cell('DIMENSÃO'), cell('CAMADAS'), cell('QUALIDADE'), cell('CONTRATO'), cell('TOTAL PEÇAS'),
    ...(temM3 ? [cell('M³'), cell('CAPA'), cell('RT')] : []),
  ]];
  const weights = [1.2, 2, 1, 1.8, 1.6, 1.4, ...(temM3 ? [1.2, 1.2, 1.2] : [])];
  const groups = equipes.map(e => [[
    cell(`Equipe ${e.numero}`),
    cell(e.dimensao || ''),
    cell(valor(e.camadas)),
    cell(e.qualidade || ''),
    cell(e.contrato || ''),
    cell(valor(totalPorEquipe(producao, e.numero))),
    ...(temM3 ? [cell(numero(m3[e.numero], 3)), cell(numero(capa[e.numero], 3)), cell(numero(rt[e.numero], 3))] : []),
  ]]);
  return { titulo: 'MATERIAL E PRODUÇÃO POR EQUIPE', head, weights, groups, fontSize: 8 };
}

export function tabelaProducaoProdutividade(folha) {
  const equipes = equipesDaFolha(folha);
  const producao = Array.isArray(folha.producao) ? folha.producao : [];
  const head = [[cell('HORA'), ...equipes.map(e => cell(`Equipe\n${e.numero}`)), cell('TOTAL')]];
  const weights = [1.4, ...equipes.map(() => 1), 1.3];
  const groups = producao.map(linha => [[
    cell(linha.hora || ''),
    ...equipes.map(e => {
      const mudanca = linha.mudancasEquipes?.[e.numero];
      const quantidade = valor(linha[`equipe${e.numero}`]);
      const texto = mudanca?.dimensao ? `${quantidade}${quantidade ? '\n' : ''}${mudanca.dimensao}` : quantidade;
      return cell(texto, 1, 1, mudanca?.dimensao ? 'orange' : null);
    }),
    cell(valor(linha.total)),
  ]]);
  if (producao.length) {
    groups.push([[
      cell('TOTAL', 1, 1, 'grey'),
      ...equipes.map(e => cell(valor(totalPorEquipe(producao, e.numero)), 1, 1, 'grey')),
      cell(valor(producao.reduce((soma, linha) => soma + (Number(linha.total) || 0), 0)), 1, 1, 'grey'),
    ]]);
  }
  return { titulo: 'PRODUÇÃO POR HORA', head, weights, groups, fontSize: 8 };
}

export function tabelaRodapeProdutividade(folha) {
  return {
    head: [[cell('QUALIDADE'), cell('CONTRATO'), cell('CAPA'), cell('RETALHO')]],
    weights: [1, 1, 1, 1],
    groups: [[[cell(folha.qualidade || ''), cell(folha.contrato || ''), cell(folha.capa || ''), cell(folha.retalho || '')]]],
    fontSize: 8,
  };
}

export function criarCabecalhoProdutividade(folha, doc, logo) {
  return (ctx) => {
    const { pdf, left, width } = ctx;
    const data = String(folha.data || '').split('-').reverse().join('/');
    pdf.setTextColor(20, 25, 30); pdf.setDrawColor(138, 148, 160); pdf.setLineWidth(.2);
    const img = pdf.getImageProperties(logo);
    const escala = Math.min(22 / img.width, 13 / img.height);
    pdf.addImage(logo, img.fileType, left, 10, img.width * escala, img.height * escala);
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(11);
    pdf.text(pdf.splitTextToSize(doc.titulo, width - 74), left + 26, 13, { baseline: 'top' });
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(7.5);
    pdf.text([`${doc.codigo} | Revisão: ${doc.revisao}`, `Aprovado: ${doc.aprovado}`], left + width, 12, { align: 'right', baseline: 'top' });
    const inicio = 25;
    pdf.line(left, inicio, left + width, inicio);
    pdf.setFontSize(8);
    const estado = folha.status === 'finalizada' ? 'Finalizada' : 'Em andamento';
    pdf.text(`Data: ${data}   |   Turno: ${folha.turno === 'noite' ? 'Noite' : 'Dia'}   |   Folha nº ${folha.numero_folha ?? '-'}   |   ${estado}`, left, inicio + 5);
    if (folha.descricao) pdf.text(pdf.splitTextToSize(`Descrição: ${folha.descricao}`, width), left, inicio + 10);
    ctx.y = inicio + 15;
  };
}