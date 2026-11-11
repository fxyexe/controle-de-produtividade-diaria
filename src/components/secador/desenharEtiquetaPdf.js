export default function desenharEtiquetaPdf(pdf, dados, logo, indice, total, agora) {
  const texto = (valor, x, y, tamanho, largura, negrito = false, alinhamento = 'left') => {
    const conteudo = String(valor || '—');
    pdf.setFont('helvetica', negrito ? 'bold' : 'normal');
    pdf.setFontSize(tamanho);
    const medida = pdf.getTextWidth(conteudo);
    if (medida > largura) pdf.setFontSize(tamanho * largura / medida);
    pdf.text(conteudo, x, y, { align: alinhamento });
  };
  const caixa = (rotulo, valor, x, y, largura, altura = 18) => {
    pdf.rect(x, y, largura, altura, 'S');
    texto(rotulo, x + largura / 2, y + 4.5, 9, largura - 6, false, 'center');
    texto(valor, x + largura / 2, y + altura - 4, 22, largura - 6, true, 'center');
  };
  pdf.setDrawColor(0);
  pdf.setTextColor(0);
  pdf.setLineWidth(0.35);
  const escalaLogo = Math.min(42 / logo.width, 12 / logo.height);
  pdf.addImage(logo.bytes, 'PNG', 5, 5, logo.width * escalaLogo, logo.height * escalaLogo, 'brasnile');
  texto('BRASNILE', 145, 10, 14, 85, true, 'right');
  texto(`SECADOR ${dados.secador || '—'}`, 145, 17, 11, 85, false, 'right');
  pdf.line(5, 22, 145, 22);
  texto('PRODUTO', 75, 29, 10, 140, false, 'center');
  texto(dados.produto, 75, 44, 34, 140, true, 'center');
  if (dados.qualidade) caixa('QUALIDADE', dados.qualidade, 5, 49, 140, 15);
  caixa('MEDIDA', dados.medida, 5, 67, 86);
  caixa('ESPESSURA', dados.espessura ? `${dados.espessura} mm` : '—', 95, 67, 50);
  pdf.line(5, 89, 145, 89);
  texto(`TURNO: ${dados.turno || '—'}`, 5, 94, 10, 50, true);
  texto(`${indice}/${total}`, 145, 94, 10, 30, true, 'right');
  const data = agora.toLocaleDateString('pt-BR');
  const hora = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  texto(`${data}  ${hora}`, 75, 96, 9, 65, false, 'center');
}