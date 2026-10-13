export function criarContextoAcabamento(pdf, folha, doc, logo) {
  const left = 10, width = pdf.internal.pageSize.getWidth() - 20;
  const ctx = { pdf, left, width, y: 10, bottom: pdf.internal.pageSize.getHeight() - 14, nextPage: null };
  const data = String(folha.data || '').split('-').reverse().join('/');
  function header() {
    pdf.setTextColor(20, 25, 30); pdf.setDrawColor(138, 148, 160); pdf.setLineWidth(.2);
    const img = pdf.getImageProperties(logo);
    const scale = Math.min(22 / img.width, 13 / img.height);
    pdf.addImage(logo, img.fileType, left, 10, img.width * scale, img.height * scale);
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(11);
    const titleLines = pdf.splitTextToSize(doc.titulo, width - 74);
    pdf.text(titleLines, left + 26, 13, { baseline: 'top' });
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(7.5);
    const meta = [`${doc.codigo} | Revisão: ${doc.revisao}`, `Data: ${doc.dataDoc}`, 'Aprovado: Tayrine'];
    pdf.text(meta, left + width, 12, { align: 'right', baseline: 'top' });
    const titleHeight = Math.max(15, titleLines.length * 4.5);
    const start = 10 + titleHeight;
    pdf.line(left, start, left + width, start);
    pdf.setFontSize(8);
    const state = folha.status === 'finalizada' ? 'Finalizada' : 'Em andamento';
    pdf.text(`Data: ${data}   |   Turno: ${folha.turno === 'noite' ? 'Noite' : 'Dia'}   |   ${state}`, left, start + 5);
    const responsible = pdf.splitTextToSize(`Responsável: ${folha.responsavel || ''}`, width);
    pdf.text(responsible, left, start + 10);
    ctx.y = start + 12 + responsible.length * 3.3;
    if (folha.editado_por) {
      const edited = pdf.splitTextToSize(`Editado por: ${folha.editado_por}`, width);
      pdf.text(edited, left, ctx.y); ctx.y += edited.length * 3.3 + 2;
    }
  }
  ctx.nextPage = () => { pdf.addPage(); header(); };
  header();
  return ctx;
}
export function escreverObservacoesAcabamento(ctx, obs) {
  const { pdf } = ctx;
  const lines = pdf.setFont('helvetica', 'normal').setFontSize(8).splitTextToSize(String(obs || ''), ctx.width - 4);
  if (ctx.y + 12 > ctx.bottom) ctx.nextPage();
  pdf.setFont('helvetica', 'bold'); pdf.text('OBS:', ctx.left, ctx.y + 4); ctx.y += 8;
  pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8);
  for (const line of lines) {
    if (ctx.y + 4 > ctx.bottom) { ctx.nextPage(); pdf.setFont('helvetica', 'bold'); pdf.text('OBS (continuação):', ctx.left, ctx.y + 4); ctx.y += 8; pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8); }
    pdf.text(line, ctx.left + 2, ctx.y + 3); ctx.y += 4;
  }
  ctx.y += 5;
}
export function numerarPaginasAcabamento(pdf, folha) {
  const total = pdf.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    pdf.setPage(i); pdf.setFont('helvetica', 'normal'); pdf.setFontSize(7); pdf.setTextColor(90, 95, 100);
    const w = pdf.internal.pageSize.getWidth(), h = pdf.internal.pageSize.getHeight();
    pdf.text(`Folha ${folha.id}`, 10, h - 7);
    pdf.text(`Página ${i} de ${total}`, w - 10, h - 7, { align: 'right' });
  }
}