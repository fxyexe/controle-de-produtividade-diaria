// Modelo do relatório de Laminação, montado a partir dos dados da folha.
export const LOGO_LAMINACAO = 'https://media.base44.com/images/public/6932e02052a59cfe50d4ca00/a12e97d1f_brasnile.jpg';

const cell = (text, rowSpan = 1, colSpan = 1, fill = null) => ({ text: text == null ? '' : String(text), rowSpan, colSpan, fill });
const valor = v => (v === 0 || v === null || v === undefined || v === '') ? '' : String(v);

const ESPESSURA = ['esp_freq', 'esp_minima', 'esp_maxima'];
const COMPRIMENTO = ['comp', 'comp2'];
const LARGURA = ['larg_freq', 'larg_minima', 'larg_maxima'];
const ESQUADRO = ['esquadro', 'esquadro2'];
const TEMPERATURA = ['temp_minima', 'temp_maxima'];
const pontos = (prefixo, n = 6) => Array.from({ length: n }, (_, i) => `${prefixo}_p${i + 1}`);
const OBS = ['obs', 'obs2', 'obs3', 'obs4', 'obs5'];

export function documentoLaminacao(folha) {
  const novo = String(folha.data || '') >= '2026-09-24';
  return {
    titulo: novo ? 'CONTROLE DE QUALIDADE LAMINAÇÃO' : `RELATÓRIO ${folha.torno || ''}`.trim(),
    codigo: 'RQ-04',
    revisao: novo ? '06' : '05',
    dataDoc: novo ? '24/09/2026' : '05/09/2024',
    aprovado: 'Tayrine',
  };
}

export function tabelaPrincipalLaminacao(folha) {
  const registros = Array.isArray(folha.registros) ? folha.registros : [];
  const head = [
    [
      cell('HORA', 2), cell('DATA', 2),
      cell('VARIAÇÃO ESP.', 1, 3, 'blue'), cell('COMP.', 1, 2),
      cell('DIMENSÕES', 1, 3, 'green'), cell('ESQUADRO', 1, 2),
      cell('TEMP.', 1, 2, 'orange'),
      cell('(1ª) ESPESSURA — 6 PONTOS NA CABECEIRA DA LÂMINA', 1, 6, 'green'),
      cell('(2ª) ESPESSURA — 6 PONTOS NA CABECEIRA DA LÂMINA', 1, 6, 'green'),
      cell('(1ª) 6 PONTOS NA LARGURA DA LÂMINA', 1, 6, 'yellow'),
      cell('(2ª) 6 PONTOS NA LARGURA DA LÂMINA', 1, 6, 'yellow'),
      cell('OBS', 1, 5),
    ],
    [
      cell('FREQ'), cell('MÍN'), cell('MÁX'),
      cell(''), cell(''),
      cell('FREQ'), cell('MÍN'), cell('MÁX'),
      cell(''), cell(''),
      cell('MÍN.'), cell('MÁX.'),
      ...Array(24).map((_, i) => cell(`P${i % 6 + 1}`)),
      ...OBS.map((_, i) => cell(`OBS ${i + 1}`)),
    ],
  ];
  const weights = [
    1.4, 1.6,
    1.2, 1.2, 1.2,
    1, 1,
    1.2, 1.2, 1.2,
    1, 1,
    1, 1,
    ...Array(24).fill(0.95),
    ...Array(5).fill(1.5),
  ];
  const groups = registros.map(reg => [[
    cell(reg.hora || ''), cell(reg.data_registro || ''),
    ...[...ESPESSURA, ...COMPRIMENTO, ...LARGURA, ...ESQUADRO, ...TEMPERATURA].map(campo => cell(valor(reg[campo]))),
    ...pontos('cab1').map(campo => cell(valor(reg[campo]))),
    ...pontos('cab2').map(campo => cell(valor(reg[campo]))),
    ...pontos('larg1').map(campo => cell(valor(reg[campo]))),
    ...pontos('larg2').map(campo => cell(valor(reg[campo]))),
    ...OBS.map(campo => cell(reg[campo] || '')),
  ]]);
  return { titulo: 'CONTROLE PRINCIPAL', head, weights, groups, fontSize: 6 };
}

export function tabelaConferenciaLaminacao(folha) {
  const linhas = Array.isArray(folha.conferencia_laminas) ? folha.conferencia_laminas : [];
  const laminas = Array.from({ length: 20 }, (_, i) => `lamina_${String(i + 1).padStart(2, '0')}`);
  const head = [[
    cell('RESPONSÁVEL'), cell('MATERIAL'), cell('CONTRATO'), cell('HORA'), cell('DATA'),
    ...laminas.map((_, i) => cell(`LÂMINA ${String(i + 1).padStart(2, '0')}`)),
  ]];
  const weights = [2.6, 3.4, 2.2, 1.5, 1.8, ...Array(20).fill(1)];
  const groups = linhas.map(linha => [[
    cell(linha.responsavel || ''), cell(linha.material || ''), cell(linha.contrato || ''),
    cell(linha.hora || ''), cell(linha.data_registro || ''),
    ...laminas.map(campo => cell(valor(linha[campo]))),
  ]]);
  return { titulo: 'CONFERÊNCIA DE LÂMINAS (RQ-04)', head, weights, groups, fontSize: 7 };
}

export function criarCabecalhoLaminacao(folha, doc, logo) {
  return (ctx) => {
    const { pdf, left, width } = ctx;
    const data = String(folha.data || '').split('-').reverse().join('/');
    pdf.setTextColor(20, 25, 30); pdf.setDrawColor(138, 148, 160); pdf.setLineWidth(.2);
    const img = pdf.getImageProperties(logo);
    const escala = Math.min(22 / img.width, 13 / img.height);
    pdf.addImage(logo, img.fileType, left, 10, img.width * escala, img.height * escala);
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(11);
    const titulo = pdf.splitTextToSize(doc.titulo, width - 74);
    pdf.text(titulo, left + 26, 13, { baseline: 'top' });
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(7.5);
    pdf.text([`${doc.codigo} | Revisão: ${doc.revisao}`, `Data: ${doc.dataDoc}`, `Aprovado: ${doc.aprovado}`], left + width, 12, { align: 'right', baseline: 'top' });
    const inicio = 10 + Math.max(15, titulo.length * 4.5);
    pdf.line(left, inicio, left + width, inicio);
    pdf.setFontSize(8);
    const estado = folha.status === 'finalizada' ? 'Finalizada' : 'Em andamento';
    pdf.text(`Torno: ${folha.torno || '-'}   |   Data: ${data}   |   Turno: ${folha.turno === 'noite' ? 'Noite' : 'Dia'}   |   ${estado}`, left, inicio + 5);
    pdf.text(pdf.splitTextToSize(`Responsável: ${folha.nome_inspector || ''}`, width), left, inicio + 10);
    ctx.y = inicio + 16;
    const materiais = (Array.isArray(folha.materiais_clientes) ? folha.materiais_clientes : []).filter(m => m && (m.material || m.cliente));
    if (materiais.length) {
      const texto = materiais.map((m, i) => `Material ${i + 1}: ${m.material || '-'}   |   Cliente ${i + 1}: ${m.cliente || '-'}`).join('      ·      ');
      pdf.text(pdf.splitTextToSize(texto, width), left, ctx.y);
      ctx.y += 6;
    }
    if (folha.editado_por) { pdf.text(`Editado por: ${folha.editado_por}`, left, ctx.y); ctx.y += 5; }
    ctx.y += 2;
  };
}