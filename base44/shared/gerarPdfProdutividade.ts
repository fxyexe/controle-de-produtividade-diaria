import { jsPDF } from 'npm:jspdf@2.5.2';
import { documentoProdutividade, criarCabecalhoProdutividade, tabelaProducaoProdutividade, tabelaMaterialProdutividade, tabelaRodapeProdutividade, LOGO_PRODUTIVIDADE } from './produtividadePdfDados.ts';
import { criarContexto, desenharTabela, escreverObservacoes, numerarPaginas, carregarImagens, bytesParaBase64 } from './pdfKit.ts';

export async function gerarPdfProdutividade(folha) {
  const equipes = Array.isArray(folha.equipes) ? folha.equipes : [];
  const producao = Array.isArray(folha.producao) ? folha.producao : [];
  if (!equipes.length && !producao.length) throw new Error('A folha não contém dados para gerar o relatório.');
  // Muitas equipes exigem mais largura: A3 quando passa de 14 equipes.
  const formato = equipes.length > 14 ? 'a3' : 'a4';
  const imgs = await carregarImagens({ logo: LOGO_PRODUTIVIDADE });
  const doc = documentoProdutividade();
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: formato, compress: false });
  pdf.setProperties({ title: `${doc.titulo} ${folha.data}`, subject: `${doc.codigo} | Folha ${folha.id}`, author: 'Brasnile Industrial LTDA' });
  const ctx = criarContexto(pdf, criarCabecalhoProdutividade(folha, doc, imgs.logo));
  desenharTabela(ctx, tabelaProducaoProdutividade(folha));
  desenharTabela(ctx, tabelaMaterialProdutividade(folha));
  desenharTabela(ctx, tabelaRodapeProdutividade(folha));
  escreverObservacoes(ctx, folha.observacoes, 'OBS');
  numerarPaginas(pdf, `Folha ${folha.id} — ${folha.descricao || ''}`);
  const bytes = new Uint8Array(pdf.output('arraybuffer'));
  return { pdfBase64: bytesParaBase64(bytes), paginas: pdf.getNumberOfPages(), linhas: producao.length };
}