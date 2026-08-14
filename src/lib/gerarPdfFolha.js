import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

// Gera um PDF (paisagem, A4) a partir de um elemento DOM, paginando quando necessário.
// Expande temporariamente contêineres com scroll/altura máxima para capturar todo o conteúdo.
export async function gerarPdfFolha(elemento, nomeArquivo = 'folha.pdf') {
  if (!elemento) return;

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

  await new Promise(r => setTimeout(r, 60));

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

  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const imgW = pageW;
  const imgH = (canvas.height * imgW) / canvas.width;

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

  pdf.save(nomeArquivo);
}