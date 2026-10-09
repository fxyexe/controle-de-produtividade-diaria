import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

// Expande temporariamente contêineres com scroll/altura máxima para capturar todo o conteúdo
// e reflete os valores atuais de inputs/selects nos atributos — o html2canvas lê o atributo,
// não a propriedade, então sem isso os dados lançados não apareceriam no PDF.
function prepararParaCaptura(elemento) {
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

  return { alterados, restaurarInputs };
}

function restaurarElemento({ alterados, restaurarInputs }) {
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

async function capturarElemento(elemento) {
  const preparo = prepararParaCaptura(elemento);
  await new Promise(r => setTimeout(r, 120));
  try {
    return await html2canvas(elemento, {
      scale: 1.4,
      backgroundColor: '#ffffff',
      useCORS: true,
      logging: false,
      scrollX: 0,
      scrollY: 0,
      windowWidth: Math.max(elemento.scrollWidth, 1200),
      windowHeight: elemento.scrollHeight,
    });
  } finally {
    restaurarElemento(preparo);
  }
}

// Gera um PDF (paisagem, A4) a partir de um elemento DOM renderizado em fluxo normal.
// Segue o mesmo padrão do arquivo morto da colagem: captura o elemento visível e fatia
// o canvas verticalmente em páginas, sem distorção e sem cortar informações no meio.
export async function gerarPdfFolha(elemento, nomeArquivo = 'folha.pdf') {
  if (!elemento) return;

  const canvas = await capturarElemento(elemento);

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

// Largura útil de uma folha A4 retrato (210mm - 10mm de margem de cada lado ≈ 190mm a 96dpi).
// É a mesma largura que o navegador usa ao imprimir, então o layout capturado fica idêntico.
const LARGURA_PAGINA_PX = 718;
// Mesma margem do "@page { margin: 10mm }" usado no botão Imprimir.
const MARGEM_MM = 10;

// O html2canvas fotografa a tela e ignora as regras @media print — era por isso que o PDF
// do Drive saía esticado, cortado e borrado. Estas regras reproduzem a impressão dentro da
// captura: fontes reduzidas das tabelas, campos sem borda e os elementos que não são impressos.
const CSS_IMPRESSAO = `
  aside, header, nav, .sticky, .print\\:hidden { display: none !important; }
  body { background: #ffffff !important; }
  table { font-size: 8px !important; }
  th, td { padding: 1px 2px !important; font-size: 8px !important; }
  input { border: none !important; background: transparent !important; font-size: 8px !important; height: 14px !important; }
`;

// Captura a folha já com a largura e o estilo da impressão, em alta resolução.
async function capturarElementoImpressao(elemento) {
  const preparo = prepararParaCaptura(elemento);
  await new Promise(r => setTimeout(r, 150));
  try {
    return await html2canvas(elemento, {
      scale: 3,
      backgroundColor: '#ffffff',
      useCORS: true,
      logging: false,
      scrollX: 0,
      scrollY: 0,
      windowWidth: LARGURA_PAGINA_PX,
      onclone: (doc) => {
        const estilo = doc.createElement('style');
        estilo.textContent = CSS_IMPRESSAO;
        doc.head.appendChild(estilo);
      },
    });
  } finally {
    restaurarElemento(preparo);
  }
}

// Gera o PDF (retrato, A4) do layout de impressão de uma folha de qualidade e devolve
// o conteúdo em base64, pronto para ser enviado ao Google Drive.
export async function gerarPdfQualidadeBase64(elemento) {
  if (!elemento) return null;

  const canvas = await capturarElementoImpressao(elemento);

  const pdf = new jsPDF('p', 'mm', 'a4');
  const pdfW = pdf.internal.pageSize.getWidth();
  const pdfH = pdf.internal.pageSize.getHeight();
  const imgW = pdfW - MARGEM_MM * 2;
  const imgH = (canvas.height * imgW) / canvas.width;

  if (imgH > pdfH - MARGEM_MM * 2) {
    let remainingHeight = imgH;
    let sourceY = 0;
    let firstPage = true;
    while (remainingHeight > 0) {
      const pageHeight = Math.min(pdfH - MARGEM_MM * 2, remainingHeight);
      const sourceHeight = (pageHeight / imgH) * canvas.height;

      const pageCanvas = document.createElement('canvas');
      pageCanvas.width = canvas.width;
      pageCanvas.height = sourceHeight;
      const ctx = pageCanvas.getContext('2d');
      // JPEG não tem transparência: pinta o fundo de branco para não sair preto no PDF
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
      ctx.drawImage(canvas, 0, sourceY, canvas.width, sourceHeight, 0, 0, canvas.width, sourceHeight);

      const pageImg = pageCanvas.toDataURL('image/jpeg', 0.95);
      if (!firstPage) pdf.addPage();
      pdf.addImage(pageImg, 'JPEG', MARGEM_MM, MARGEM_MM, imgW, pageHeight);

      firstPage = false;
      sourceY += sourceHeight;
      remainingHeight -= pageHeight;
    }
  } else {
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', MARGEM_MM, MARGEM_MM, imgW, imgH);
  }

  return pdf.output('datauristring').split(',')[1];
}