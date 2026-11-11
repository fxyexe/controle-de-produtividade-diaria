import JsBarcode from 'jsbarcode';

// Código de barras CODE128 desenhado num canvas próprio para entrar no PDF.
function desenharCodigoBarras(codigo) {
  const canvas = document.createElement('canvas');
  JsBarcode(canvas, codigo, { format: 'CODE128', width: 3, height: 90, displayValue: false, margin: 0 });
  return canvas;
}

export default function desenharEtiquetaPdf(pdf, dados, logo, indice, total, agora) {
  // Papel físico 100 × 150 mm; conteúdo horizontal 150 × 100 mm já girado na imagem.
  const papelLargura = pdf.internal.pageSize.getWidth();
  const papelAltura = pdf.internal.pageSize.getHeight();
  const largura = papelAltura;
  const altura = papelLargura;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(papelLargura * 8);
  canvas.height = Math.round(papelAltura * 8);
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width / papelLargura, canvas.height / papelAltura);
  ctx.translate(papelLargura, 0);
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, largura, altura);
  ctx.fillStyle = '#000000';
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 0.35;
  ctx.textBaseline = 'middle';
  const texto = (valor, x, y, tamanho, limite, negrito = false, alinhamento = 'center') => {
    const conteudo = String(valor || '-');
    const fonte = negrito ? '700' : '400';
    ctx.font = `${fonte} ${tamanho}px Arial, sans-serif`;
    const medida = ctx.measureText(conteudo).width;
    if (medida > limite) ctx.font = `${fonte} ${tamanho * limite / medida}px Arial, sans-serif`;
    ctx.textAlign = alinhamento;
    ctx.fillText(conteudo, x, y);
  };
  const caixa = (rotulo, valor, x, y, w, h, tamanho = 9) => {
    ctx.strokeRect(x, y, w, h);
    texto(rotulo, x + w / 2, y + 4, 2.8, w - 5);
    texto(valor, x + w / 2, y + h * 0.66, tamanho, w - 6, true);
  };

  // Moldura sem a linha de baixo: o fundo da linha do lote fecha a etiqueta.
  ctx.beginPath();
  ctx.moveTo(2, 88);
  ctx.lineTo(2, 2);
  ctx.lineTo(148, 2);
  ctx.lineTo(148, 88);
  ctx.stroke();

  const escalaLogo = Math.min(36 / logo.width, 13 / logo.height);
  ctx.drawImage(logo, 5, 5, logo.width * escalaLogo, logo.height * escalaLogo);
  texto('BRASNILE', 95, 9, 5.5, 70, true);
  texto('ETIQUETA 100 x 150 mm', 95, 16.5, 2.7, 70);
  texto(`${indice}/${total}`, 146, 9, 4, 16, true, 'right');

  // Código de barras único do produto, no lugar do campo PRODUTO.
  ctx.strokeRect(2, 22, 146, 18);
  const barras = desenharCodigoBarras(dados.codigo || 'BR-SEM-CODIGO');
  const limiteBarras = 92;
  const limiteAltura = 13;
  const escalaBarras = Math.min(limiteBarras / barras.width, limiteAltura / barras.height);
  const larguraBarras = barras.width * escalaBarras;
  const alturaBarras = barras.height * escalaBarras;
  ctx.drawImage(
    barras,
    6 + (limiteBarras - larguraBarras) / 2,
    23.5 + (limiteAltura - alturaBarras) / 2,
    larguraBarras,
    alturaBarras
  );
  texto(dados.descricao, 123, 31, 9, 44, true);

  caixa('QUALIDADE', dados.qualidade || '-', 2, 40, 73, 18, 10);
  caixa('MEDIDA', dados.medida, 75, 40, 73, 18, 9);
  caixa('ESPESSURA', dados.espessura ? `${dados.espessura} mm` : '-', 2, 58, 73, 16, 8);
  caixa('SECADOR', dados.secador, 75, 58, 73, 16, 7);
  caixa('LOTE (EXEMPLO)', 'TESTE 001', 2, 74, 73, 14, 5.5);
  caixa('TURNO', dados.turno, 75, 74, 34, 14, 8);

  const hora = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const dia = agora.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  caixa('HORÁRIO', `${dia} ${hora}`, 111, 74, 37, 14, 5);

  // A rotação está nos pixels, sem depender da orientação automática do navegador.
  pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, papelLargura, papelAltura, `etiqueta-${indice}`, 'FAST');
}