import JsBarcode from 'jsbarcode';

const PT_POR_MM = 72 / 25.4;
// Resolução usada só para girar a marca (o restante é vetorial).
const RES_LOGO = 16;

// A etiqueta é desenhada em VETOR: textos e barras saem nítidos em qualquer
// resolução da impressora (nada de imagem borrada/“tremida”).
// Conteúdo em mm, 150 × 100 (paisagem), girado para o papel 100 × 150.
// Ponto do conteúdo (x, y) → papel (100 − y, x).

// Lê o desenho do código de barras como blocos de barras (só geometria).
function lerBarras(codigo) {
  const canvas = document.createElement('canvas');
  JsBarcode(canvas, codigo, { format: 'CODE128', width: 1, height: 10, displayValue: false, margin: 0 });
  const dados = canvas.getContext('2d').getImageData(0, 0, canvas.width, 1).data;
  const barras = [];
  let inicio = -1;
  for (let i = 0; i < canvas.width; i += 1) {
    const escuro = dados[i * 4 + 3] > 0 && dados[i * 4] < 128;
    if (escuro && inicio < 0) inicio = i;
    if (inicio >= 0 && (!escuro || i === canvas.width - 1)) {
      barras.push([inicio, (escuro ? i + 1 : i) - inicio]);
      inicio = -1;
    }
  }
  return { modulos: canvas.width, barras };
}

// A marca entra como bitmap girado (só ela é imagem; o texto é vetorial).
function prepararLogo(logo, larguraMm, alturaMm) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(alturaMm * RES_LOGO);
  canvas.height = Math.round(larguraMm * RES_LOGO);
  const ctx = canvas.getContext('2d');
  ctx.translate(canvas.width, 0);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(logo, 0, 0, larguraMm * RES_LOGO, alturaMm * RES_LOGO);
  return canvas.toDataURL('image/png');
}

// Helvetica padrão do PDF só aceita ASCII sem risco de acento quebrado.
const limpar = (valor) =>
  String(valor == null ? '-' : valor)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, '');

export default function desenharEtiquetaPdf(pdf, dados, logo, indice, total, agora) {
  const papelLargura = pdf.internal.pageSize.getWidth();

  pdf.setDrawColor(0);
  pdf.setFillColor(0);
  pdf.setTextColor(0);
  pdf.setLineWidth(0.35);

  const medir = (conteudo, tamanhoMm, negrito) => {
    pdf.setFont('helvetica', negrito ? 'bold' : 'normal');
    pdf.setFontSize(tamanhoMm * PT_POR_MM);
    return pdf.getTextWidth(conteudo);
  };

  // Escreve o texto começando em `inicioX` (eixo do conteúdo), centrado em cy.
  const escrever = (conteudo, inicioX, cy, tamanhoMm, negrito) => {
    pdf.setFont('helvetica', negrito ? 'bold' : 'normal');
    pdf.setFontSize(tamanhoMm * PT_POR_MM);
    pdf.text(conteudo, papelLargura - cy - 0.35 * tamanhoMm, inicioX, { angle: 270 });
  };

  const texto = (valor, cx, cy, tamanhoMm, limiteMm, negrito = false, alinhamento = 'center') => {
    const conteudo = limpar(valor);
    let tamanho = tamanhoMm;
    let largura = medir(conteudo, tamanho, negrito);
    if (largura > limiteMm) {
      tamanho *= limiteMm / largura;
      largura = medir(conteudo, tamanho, negrito);
    }
    let inicio = cx;
    if (alinhamento === 'center') inicio = cx - largura / 2;
    else if (alinhamento === 'right') inicio = cx - largura;
    escrever(conteudo, inicio, cy, tamanho, negrito);
  };

  // Volume em M³ com o 3 sobrescrito (o "³" solto quebra no PDF).
  const textoM3 = (valor, cx, cy, tamanhoMm, limiteMm) => {
    const base = `${limpar(valor)} M`;
    const expoente = '3';
    const vao = 0.4;
    let tamBase = tamanhoMm;
    let tamExp = tamanhoMm * 0.62;
    const totalInicial =
      medir(base, tamBase, true) + medir(expoente, tamExp, true) + vao;
    if (totalInicial > limiteMm) {
      const fator = limiteMm / totalInicial;
      tamBase *= fator;
      tamExp *= fator;
    }
    const larguraBase = medir(base, tamBase, true);
    const larguraExp = medir(expoente, tamExp, true);
    const inicio = cx - (larguraBase + larguraExp + vao) / 2;
    escrever(base, inicio, cy, tamBase, true);
    escrever(expoente, inicio + larguraBase + vao, cy - 0.32 * tamBase, tamExp, true);
  };

  const caixa = (rotulo, valor, x, y, w, h, tamanho = 9) => {
    // Retângulo girado: continua sendo um retângulo alinhado no papel.
    pdf.rect(papelLargura - y - h, x, h, w, 'S');
    texto(rotulo, x + w / 2, y + 4, 2.8, w - 5);
    texto(valor, x + w / 2, y + h * 0.66, tamanho, w - 6, true);
  };

  // Moldura sem a linha de baixo: o fundo da linha do lote fecha a etiqueta.
  pdf.line(papelLargura - 88, 2, papelLargura - 2, 2);
  pdf.line(papelLargura - 2, 2, papelLargura - 2, 148);
  pdf.line(papelLargura - 2, 148, papelLargura - 88, 148);

  const escalaLogo = Math.min(36 / logo.width, 13 / logo.height);
  const larguraLogo = logo.width * escalaLogo;
  const alturaLogo = logo.height * escalaLogo;
  pdf.addImage(
    prepararLogo(logo, larguraLogo, alturaLogo),
    'PNG',
    papelLargura - 5 - alturaLogo,
    5,
    alturaLogo,
    larguraLogo,
    `logo-${indice}`
  );

  textoM3(dados.m3 || '-', 95, 13, 11, 70);
  texto(`${indice}/${total}`, 146, 9, 4, 16, true, 'right');

  // Código de barras: barras vetoriais, módulo de largura uniforme.
  pdf.rect(papelLargura - 22 - 18, 2, 18, 146, 'S');
  const codigoBarras = limpar(dados.codigo || 'BR-SEM-CODIGO');
  const { modulos, barras } = lerBarras(codigoBarras);
  const larguraMaxima = 100;
  const moduloMm = larguraMaxima / modulos;
  const larguraBarras = modulos * moduloMm;
  const alturaBarra = 10;
  const x0 = 2 + (146 - larguraBarras) / 2;
  const y0 = 22 + (18 - alturaBarra) / 2;
  const esquerda = papelLargura - y0 - alturaBarra;
  barras.forEach(([inicio, quantidade]) => {
    pdf.rect(esquerda, x0 + inicio * moduloMm, alturaBarra, quantidade * moduloMm, 'F');
  });

  caixa('QUALIDADE', dados.qualidade || '-', 2, 40, 73, 18, 10);
  caixa('MEDIDA', dados.medida, 75, 40, 73, 18, 9);
  caixa('ESPESSURA', dados.espessura ? `${dados.espessura} mm` : '-', 2, 58, 73, 16, 8);
  caixa('SECADOR', dados.secador, 75, 58, 73, 16, 7);
  caixa('LOTE (EXEMPLO)', 'TESTE 001', 2, 74, 73, 14, 5.5);
  caixa('TURNO', dados.turno, 75, 74, 34, 14, 8);

  const hora = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const dia = agora.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  caixa('HORARIO', `${dia} ${hora}`, 111, 74, 37, 14, 5);
}