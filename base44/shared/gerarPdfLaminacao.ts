import { jsPDF } from 'npm:jspdf@2.5.2';
import { documentoLaminacao, criarCabecalhoLaminacao, tabelaPrincipalLaminacao, tabelaConferenciaLaminacao, LOGO_LAMINACAO } from './laminacaoPdfDados.ts';
import { criarContexto, desenharTabela, escreverObservacoes, numerarPaginas, carregarImagens, inserirImagem, bytesParaBase64, assinaturaPermitida } from './pdfKit.ts';

// A assinatura fica em arquivo privado (file_uri) e só abre por link assinado.
async function urlAssinatura(arquivo, base44) {
  if (String(arquivo).startsWith('https://')) {
    if (!assinaturaPermitida(arquivo)) throw new Error('A assinatura não está no armazenamento deste aplicativo.');
    return arquivo;
  }
  const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: arquivo, expires_in: 300 });
  if (!signed_url) throw new Error('Não foi possível acessar a assinatura privada.');
  return signed_url;
}

export async function gerarPdfLaminacao(folha, base44) {
  const principal = tabelaPrincipalLaminacao(folha);
  const laminas = tabelaConferenciaLaminacao(folha);
  if (!principal.groups.length && !laminas.groups.length) throw new Error('A folha não contém dados para gerar o relatório.');
  const urls = { logo: LOGO_LAMINACAO };
  if (folha.assinatura_url) {
    urls.assinatura = await urlAssinatura(folha.assinatura_url, base44);
  }
  const imgs = await carregarImagens(urls);
  const doc = documentoLaminacao(folha);
  // A folha tem muitas colunas — o papel paisagem A3 mantém os números legíveis.
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a3', compress: false });
  pdf.setProperties({ title: `${doc.titulo} ${folha.data}`, subject: `${doc.codigo} | Folha ${folha.id}`, author: 'Brasnile Industrial LTDA' });
  const ctx = criarContexto(pdf, criarCabecalhoLaminacao(folha, doc, imgs.logo));
  desenharTabela(ctx, principal);
  desenharTabela(ctx, laminas);
  escreverObservacoes(ctx, folha.obs_geral, 'OBS');
  const alturaAssinatura = imgs.assinatura ? 29 : 14;
  if (ctx.y + alturaAssinatura > ctx.bottom) ctx.nextPage();
  if (imgs.assinatura) inserirImagem(ctx, imgs.assinatura, 55, 18);
  else ctx.y += 7;
  pdf.setDrawColor(100, 110, 120); pdf.line(ctx.left + ctx.width / 2 - 35, ctx.y, ctx.left + ctx.width / 2 + 35, ctx.y);
  pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8); pdf.setTextColor(40, 45, 50);
  pdf.text('Assinatura responsável do setor', ctx.left + ctx.width / 2, ctx.y + 4, { align: 'center' });
  numerarPaginas(pdf, `Folha ${folha.id} — ${folha.torno || ''}`);
  const bytes = new Uint8Array(pdf.output('arraybuffer'));
  return { pdfBase64: bytesParaBase64(bytes), paginas: pdf.getNumberOfPages(), linhas: principal.groups.length + laminas.groups.length };
}