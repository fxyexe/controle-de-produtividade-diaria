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
  ctx.strokeRect(2, 2, largura - 4, altura - 4);
  const escalaLogo = Math.min(36 / logo.width, 13 / logo.height);
  ctx.drawImage(logo, 5, 5, logo.width * escalaLogo, logo.height * escalaLogo);
  texto('BRASNILE', 112, 9, 5.5, 66, true);
  texto('ETIQUETA 100 x 150 mm', 112, 17, 2.7, 66);
  caixa('PRODUTO', dados.produto, 2, 22, 146, 18, 10);
  caixa('QUALIDADE', dados.qualidade || 'PADRÃO (EXEMPLO)', 2, 40, 73, 18, 8);
  caixa('MEDIDA', dados.medida, 75, 40, 73, 18, 9);
  caixa('ESPESSURA', dados.espessura ? `${dados.espessura} mm` : '-', 2, 58, 73, 16, 8);
  caixa('SECADOR', dados.secador, 75, 58, 73, 16, 7);
  caixa('LOTE (EXEMPLO)', 'TESTE 001', 2, 74, 73, 14, 5.5);
  caixa('TURNO', dados.turno, 75, 74, 73, 14, 5.5);
  texto(agora.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }), 5, 91.5, 2.6, 110, false, 'left');
  texto(`${indice}/${total}`, 145, 91.5, 3, 22, true, 'right');
  texto('BASE DA ETIQUETA - 100 x 150 mm', 75, 96, 2.5, 140);
  // A rotação está nos pixels, sem depender da orientação automática do navegador.
  pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, papelLargura, papelAltura, `etiqueta-${indice}`, 'FAST');
}