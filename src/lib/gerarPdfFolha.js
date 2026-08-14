import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

// Captura um elemento como canvas, expandindo temporariamente contêineres
// com scroll/altura máxima para registrar todo o conteúdo (não só a parte visível).
async function capturar(elemento) {
  const alterados = [];
  elemento.querySelectorAll('*').forEach(el => {
    const st = getComputedStyle(el);
    const temScroll = ['auto', 'scroll'].includes(st.overflow) || ['auto', 'scroll'].includes(st.overflowY);
    const temMaxAltura = st.maxHeight && st.maxHeight !== 'none';
    if (temScroll && temMaxAltura) {
      alterados.push({ el, ov: el.style.overflow, ma: el.style.maxHeight });
      el.style.overflow = 'visible';
      el.style.maxHeight = 'none';
    }
  });

  await new Promise(r => setTimeout(r, 80));

  let canvas;
  try {
    canvas = await html2canvas(elemento, {
      scale: 1.5,
      backgroundColor: '#ffffff',
      useCORS: true,
      logging: false,
      windowWidth: Math.max(elemento.scrollWidth, 1200),
      windowHeight: elemento.scrollHeight,
    });
  } finally {
    alterados.forEach(({ el, ov, ma }) => {
      el.style.overflow = ov;
      el.style.maxHeight = ma;
    });
  }
  return canvas;
}

// Gera um PDF (paisagem, A4) a partir de um contêiner que possui várias seções
// marcadas com a classe "pdf-folha". Cada seção vira sua(s) própria(s) página(s),
// garantindo que cada folha comece em uma página nova e não seja cortada no meio.
export async function gerarPdfFolhas(container, nomeArquivo = 'folha.pdf') {
  if (!container) return;
  const secoes = Array.from(container.querySelectorAll('.pdf-folha'));
  if (secoes.length === 0) return;

  const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();

  for (let i = 0; i < secoes.length; i++) {
    const canvas = await capturar(secoes[i]);
    const imgData = canvas.toDataURL('image/png');
    const imgW = pageW;
    const imgH = (canvas.height * imgW) / canvas.width;

    if (i > 0) pdf.addPage();

    if (imgH <= pageH) {
      pdf.addImage(imgData, 'PNG', 0, 0, imgW, imgH);
    } else {
      let heightLeft = imgH;
      let position = 0;
      pdf.addImage(imgData, 'PNG', 0, position, imgW, imgH);
      heightLeft -= pageH;
      while (heightLeft > 0) {
        position -= pageH;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgW, imgH);
        heightLeft -= pageH;
      }
    }
  }

  pdf.save(nomeArquivo);
}