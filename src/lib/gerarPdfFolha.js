import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

// Gera um PDF (paisagem, A4) a partir de um elemento DOM renderizado em fluxo normal.
// Segue o mesmo padrão do arquivo morto da colagem: captura o elemento visível e fatia
// o canvas verticalmente em páginas, sem distorção e sem cortar informações no meio.
export async function gerarPdfFolha(elemento, nomeArquivo = 'folha.pdf') {
  if (!elemento) return;

  // Expande temporariamente contêineres com scroll/altura máxima para capturar todo o conteúdo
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

  // html2canvas não renderiza o valor atual de <input>/<textarea>/<select> (lê o
  // atributo, não a propriedade). Reflete os valores atuais nos atributos antes de
  // capturar e restaura depois, para o PDF sair com todos os dados lançados.
  const restaurarInputs = [];
  elemento.querySelectorAll('input, textarea, select').forEach(el => {
    if (el.tagName === 'TEXTAREA') {
      restaurarInputs.push({ el, tipo: 'textarea', tc: el.textContent });
      el.textContent = el.value;
    } else if (el.tagName === 'SELECT') {
      const opt = Array.from(el.options).find(o => o.selected);
      restaurarInputs.push({ el, tipo: 'select', val: el.getAttribute('value') });
      if (opt) el.setAttribute('value', opt.text);
    } else if (el.type === 'checkbox' || el.type === 'radio') {
      restaurarInputs.push({ el, tipo: 'checked', attr: el.getAttribute('checked') });
      if (el.checked) el.setAttribute('checked', 'checked'); else el.removeAttribute('checked');
    } else {
      restaurarInputs.push({ el, tipo: 'value', attr: el.getAttribute('value') });
      el.setAttribute('value', el.value);
    }
  });

  await new Promise(r => setTimeout(r, 120));

  let canvas;
  try {
    canvas = await html2canvas(elemento, {
      scale: 1.5,
      backgroundColor: '#ffffff',
      useCORS: true,
      logging: false,
      scrollX: 0,
      scrollY: 0,
      windowWidth: Math.max(elemento.scrollWidth, 1200),
      windowHeight: elemento.scrollHeight,
    });
  } finally {
    alterados.forEach(({ el, ov, ma }) => {
      el.style.overflow = ov;
      el.style.maxHeight = ma;
    });
    restaurarInputs.forEach(r => {
      if (r.tipo === 'textarea') { r.el.textContent = r.tc; }
      else if (r.tipo === 'select') { if (r.val == null) r.el.removeAttribute('value'); else r.el.setAttribute('value', r.val); }
      else if (r.tipo === 'checked') { if (r.attr == null) r.el.removeAttribute('checked'); else r.el.setAttribute('checked', r.attr); }
      else { if (r.attr == null) r.el.removeAttribute('value'); else r.el.setAttribute('value', r.attr); }
    });
  }

  const pdf = new jsPDF('l', 'mm', 'a4');
  const pdfW = pdf.internal.pageSize.getWidth();
  const pdfH = pdf.internal.pageSize.getHeight();
  const imgW = pdfW - 10;
  const imgH = (canvas.height * imgW) / canvas.width;

  if (imgH > pdfH - 10) {
    let remainingHeight = imgH;
    let sourceY = 0;
    let firstPage = true;
    while (remainingHeight > 0) {
      const pageHeight = Math.min(pdfH - 10, remainingHeight);
      const sourceHeight = (pageHeight / imgH) * canvas.height;

      const pageCanvas = document.createElement('canvas');
      pageCanvas.width = canvas.width;
      pageCanvas.height = sourceHeight;
      const ctx = pageCanvas.getContext('2d');
      ctx.drawImage(canvas, 0, sourceY, canvas.width, sourceHeight, 0, 0, canvas.width, sourceHeight);

      const pageImg = pageCanvas.toDataURL('image/png');
      if (!firstPage) pdf.addPage();
      pdf.addImage(pageImg, 'PNG', 5, 5, imgW, pageHeight);

      firstPage = false;
      sourceY += sourceHeight;
      remainingHeight -= pageHeight;
    }
  } else {
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 5, 5, imgW, imgH);
  }

  pdf.save(nomeArquivo);
}