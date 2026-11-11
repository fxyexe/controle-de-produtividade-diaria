export default function desenharEtiquetaPdf(pdf, dados, logo, indice, total, agora) {
  // Desenho direto em 8 pontos/mm: 800 × 1200 pontos, sem rotação ou captura de HTML.
  const largura = pdf.internal.pageSize.getWidth();
  const altura = pdf.internal.pageSize.getHeight();
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(largura * 8);
  canvas.height = Math.round(altura * 8);
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width / largura, canvas.height / altura);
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
  ctx.strokeRect(2, 2, largura - 4, altura - 4);
  const escalaLogo = Math.min(36 / logo.width, 13 / logo.height);
  ctx.drawImage(logo, 5, 5, logo.width * escalaLogo, logo.height * escalaLogo);
  texto('BRASNILE', 72, 9, 5.5, 46, true);
  texto('ETIQUETA 100 x 150 mm', 72, 17, 2.7, 46);
  caixa('PRODUTO', dados.produto, 2, 22, 96, 28, 10);
  caixa('QUALIDADE', dados.qualidade || 'PADRÃO (EXEMPLO)', 2, 50, 96, 20, 8);
  caixa('MEDIDA', dados.medida, 2, 70, 96, 24, 9);
  caixa('ESPESSURA', dados.espessura ? `${dados.espessura} mm` : '-', 2, 94, 48, 24, 8);
  caixa('SECADOR', dados.secador, 50, 94, 48, 24, 7);
  caixa('LOTE (EXEMPLO)', 'TESTE 001', 2, 118, 48, 18, 5.5);
  caixa('TURNO', dados.turno, 50, 118, 48, 18, 5.5);
  texto(agora.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }), 5, 140, 2.6, 64, false, 'left');
  texto(`${indice}/${total}`, 95, 140, 3, 22, true, 'right');
  texto('BASE DA ETIQUETA - 100 x 150 mm', 50, 145.5, 2.5, 90);
  // Uma única imagem cobre a página física inteira, sem matrizes de transformação.
  pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, largura, altura, `etiqueta-${indice}`, 'FAST');
}