const PALETA = { yellow: [255, 249, 219], green: [232, 247, 232], blue: [233, 243, 255] };
const soma = values => values.reduce((a, b) => a + b, 0);
// Calcula cada célula em milímetros, não usa posições ou recortes da tela.
function prepararGrupo(pdf, rows, widths, header = false) {
  const fontSize = widths.length >= 14 ? 7.5 : 8;
  const lineHeight = fontSize * 25.4 / 72 * 1.15;
  const heights = rows.map(() => header ? 6 : 5.2);
  const grid = rows.map(() => []);
  const cells = [];
  rows.forEach((row, ri) => {
    let ci = 0;
    row.forEach(raw => {
      while (grid[ri][ci]) ci++;
      const cell = raw != null && typeof raw === 'object' ? raw : { text: raw ?? '' };
      const colSpan = cell.colSpan || 1;
      const rowSpan = cell.rowSpan || 1;
      if (ci + colSpan > widths.length || ri + rowSpan > rows.length) throw new Error('Estrutura de tabela inválida. O PDF não foi enviado.');
      const width = soma(widths.slice(ci, ci + colSpan));
      pdf.setFont('helvetica', header ? 'bold' : 'normal');
      pdf.setFontSize(fontSize);
      const text = String(cell.text ?? '').replace(/\r\n/g, '\n');
      const lines = text ? pdf.splitTextToSize(text, Math.max(1, width - 2.4)) : [];
      const item = { ...cell, text, lines, width, ri, ci, rowSpan, colSpan };
      cells.push(item);
      for (let r = ri; r < ri + rowSpan; r++) for (let c = ci; c < ci + colSpan; c++) {
        if (grid[r][c]) throw new Error('Células sobrepostas no relatório. O PDF não foi enviado.');
        grid[r][c] = item;
      }
      ci += colSpan;
    });
  });
  cells.sort((a, b) => a.rowSpan - b.rowSpan).forEach(c => {
    const needed = c.lines.length * lineHeight + 2;
    const current = soma(heights.slice(c.ri, c.ri + c.rowSpan));
    if (needed > current) for (let r = c.ri; r < c.ri + c.rowSpan; r++) heights[r] += (needed - current) / c.rowSpan;
  });
  if (grid.some(row => widths.some((_, ci) => !row[ci]))) throw new Error('Colunas incompletas no relatório. O PDF não foi enviado.');
  return { cells, heights, height: soma(heights), lineHeight, fontSize, header, grid };
}
function desenharGrupo(ctx, group, widths) {
  const { pdf, left } = ctx;
  group.cells.forEach(c => {
    const x = left + soma(widths.slice(0, c.ci));
    const y = ctx.y + soma(group.heights.slice(0, c.ri));
    const height = soma(group.heights.slice(c.ri, c.ri + c.rowSpan));
    pdf.setFillColor(...(PALETA[c.fill] || (group.header ? [236, 240, 245] : [255, 255, 255])));
    pdf.setDrawColor(138, 148, 160);
    pdf.setLineWidth(.15);
    pdf.rect(x, y, c.width, height, 'FD');
    if (c.lines.length) {
      pdf.setTextColor(20, 25, 30);
      pdf.setFont('helvetica', group.header ? 'bold' : 'normal');
      pdf.setFontSize(group.fontSize);
      const textY = y + (height - c.lines.length * group.lineHeight) / 2;
      pdf.text(c.lines, x + c.width / 2, textY, { align: 'center', baseline: 'top', lineHeightFactor: 1.15 });
    }
  });
  ctx.y += group.height;
}
export function desenharTabelaAcabamento(ctx, table) {
  if (!table.groups.length) return;
  const totalWeight = soma(table.weights);
  const widths = table.weights.map(w => ctx.width * w / totalWeight);
  const head = prepararGrupo(ctx.pdf, table.head, widths, true);
  const groups = table.groups.map(g => prepararGrupo(ctx.pdf, g, widths));
  if (ctx.y + head.height + groups[0].height + (table.titulo ? 7 : 0) > ctx.bottom) ctx.nextPage();
  if (table.titulo) {
    ctx.pdf.setFont('helvetica', 'bold'); ctx.pdf.setFontSize(9);
    ctx.pdf.setTextColor(20, 25, 30); ctx.pdf.text(table.titulo, ctx.left, ctx.y + 4); ctx.y += 7;
  }
  desenharGrupo(ctx, head, widths);
  for (const group of groups) {
    if (ctx.y + group.height > ctx.bottom) { ctx.nextPage(); desenharGrupo(ctx, head, widths); }
    if (ctx.y + group.height > ctx.bottom) {
      // Grupo excepcionalmente alto: repete os valores mesclados em cada linha.
      // Nenhum texto é descartado ou reduzido para caber em uma única página.
      for (const row of group.grid) {
        const expanded = prepararGrupo(ctx.pdf, [row.map(c => ({ text: c.text, fill: c.fill }))], widths);
        if (ctx.y + expanded.height > ctx.bottom) { ctx.nextPage(); desenharGrupo(ctx, head, widths); }
        if (ctx.y + expanded.height > ctx.bottom) throw new Error('Um texto da tabela excede a página. O PDF não foi enviado.');
        desenharGrupo(ctx, expanded, widths);
      }
    } else desenharGrupo(ctx, group, widths);
  }
  ctx.y += 4;
}