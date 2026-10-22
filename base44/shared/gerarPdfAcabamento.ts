import { jsPDF } from 'npm:jspdf@2.5.2';
import { documentoAcabamento, tabelaRegistrosAcabamento, tabelasEspecificacoesAcabamento } from './acabamentoPdfDados.ts';
import { desenharTabelaAcabamento } from './acabamentoPdfTabela.ts';
import { carregarImagensAcabamento, inserirImagemAcabamento } from './acabamentoPdfImagens.ts';
import { criarContextoAcabamento, escreverObservacoesAcabamento, numerarPaginasAcabamento } from './acabamentoPdfPagina.ts';

export async function gerarPdfAcabamento(folha, base44) {
  const table = tabelaRegistrosAcabamento(folha);
  if (!table.groups.length) throw new Error('A folha não contém linhas para gerar o relatório.');
  const imgs = await carregarImagensAcabamento(folha, base44);
  const wide = ['produto_acabado', 'lixadeira', 'prensa', 'formao'].includes(folha.tipo);
  const pdf = new jsPDF({ orientation: wide ? 'landscape' : 'portrait', unit: 'mm', format: 'a4', compress: false });
  const doc = documentoAcabamento(folha);
  pdf.setProperties({ title: `${doc.titulo} ${folha.data}`, subject: `${doc.codigo} | Folha ${folha.id}`, author: 'Brasnile Industrial LTDA' });
  const ctx = criarContextoAcabamento(pdf, folha, doc, imgs.logo);
  if (imgs.referencia) inserirImagemAcabamento(ctx, imgs.referencia, ctx.width * .85, 48);
  for (const spec of tabelasEspecificacoesAcabamento(folha)) desenharTabelaAcabamento(ctx, spec);
  const stamps = Object.keys(imgs).filter(k => k.startsWith('carimbo'));
  if (stamps.length) {
    if (ctx.y + 44 > ctx.bottom) ctx.nextPage();
    const initialY = ctx.y;
    const space = ctx.width / stamps.length;
    stamps.forEach((key, i) => {
      const info = pdf.getImageProperties(imgs[key]);
      const scale = Math.min((space - 3) / info.width, 40 / info.height);
      pdf.addImage(imgs[key], info.fileType, ctx.left + i * space, initialY, info.width * scale, info.height * scale);
    });
    ctx.y += 44;
  }
  desenharTabelaAcabamento(ctx, table);
  escreverObservacoesAcabamento(ctx, folha.obs);
  const signatureHeight = imgs.assinatura ? 29 : 14;
  if (ctx.y + signatureHeight > ctx.bottom) ctx.nextPage();
  if (imgs.assinatura) inserirImagemAcabamento(ctx, imgs.assinatura, 55, 18);
  else ctx.y += 7;
  pdf.setDrawColor(100, 110, 120); pdf.line(ctx.left + ctx.width / 2 - 35, ctx.y, ctx.left + ctx.width / 2 + 35, ctx.y);
  pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8); pdf.setTextColor(40, 45, 50);
  pdf.text('Assinatura responsável do setor', ctx.left + ctx.width / 2, ctx.y + 4, { align: 'center' });
  numerarPaginasAcabamento(pdf, folha);
  const bytes = new Uint8Array(pdf.output('arraybuffer'));
  const chunks = [];
  for (let i = 0; i < bytes.length; i += 32768) chunks.push(String.fromCharCode(...bytes.subarray(i, i + 32768)));
  return { pdfBase64: btoa(chunks.join('')), paginas: pdf.getNumberOfPages(), linhas: table.groups.reduce((n, g) => n + g.length, 0) };
}