// Kit de geração de PDF por dados: contexto de página, tabela nativa,
// imagens, observações e numeração. Nada depende da tela, de inputs ou
// de captura de imagem — cada célula é calculada em milímetros.

const PALETA = {
  yellow: [255, 249, 219],
  green: [232, 247, 232],
  blue: [233, 243, 255],
  orange: [255, 240, 226],
  grey: [236, 240, 245],
};

export const somar = valores => valores.reduce((a, b) => a + b, 0);

export function criarContexto(pdf, desenharCabecalho) {
  const left = 10;
  const width = pdf.internal.pageSize.getWidth() - 20;
  const ctx = { pdf, left, width, y: 10, bottom: pdf.internal.pageSize.getHeight() - 14, nextPage: null };
  ctx.nextPage = () => { pdf.addPage(); desenharCabecalho(ctx); };
  desenharCabecalho(ctx);
  return ctx;
}

function prepararGrupo(pdf, linhas, larguras, cabecalho, fonte) {
  const fontSize = fonte || (larguras.length >= 14 ? 7.5 : 8);
  const alturaLinha = fontSize * 25.4 / 72 * 1.15;
  const alturas = linhas.map(() => (cabecalho ? 6 : 5.2));
  const grade = linhas.map(() => []);
  const celulas = [];
  linhas.forEach((linha, ri) => {
    let ci = 0;
    linha.forEach(bruto => {
      while (grade[ri][ci]) ci++;
      const celula = bruto != null && typeof bruto === 'object' ? bruto : { text: bruto ?? '' };
      const colSpan = celula.colSpan || 1;
      const rowSpan = celula.rowSpan || 1;
      if (ci + colSpan > larguras.length || ri + rowSpan > linhas.length) throw new Error('Estrutura de tabela inválida. O PDF não foi enviado.');
      const largura = somar(larguras.slice(ci, ci + colSpan));
      pdf.setFont('helvetica', cabecalho ? 'bold' : 'normal');
      pdf.setFontSize(fontSize);
      const texto = String(celula.text ?? '').replace(/\r\n/g, '\n');
      const partes = texto ? pdf.splitTextToSize(texto, Math.max(1, largura - 2.4)) : [];
      const item = { ...celula, text: texto, lines: partes, width: largura, ri, ci, rowSpan, colSpan };
      celulas.push(item);
      for (let r = ri; r < ri + rowSpan; r++) for (let c = ci; c < ci + colSpan; c++) {
        if (grade[r][c]) throw new Error('Células sobrepostas no relatório. O PDF não foi enviado.');
        grade[r][c] = item;
      }
      ci += colSpan;
    });
  });
  celulas.sort((a, b) => a.rowSpan - b.rowSpan).forEach(c => {
    const necessario = c.lines.length * alturaLinha + 2;
    const atual = somar(alturas.slice(c.ri, c.ri + c.rowSpan));
    if (necessario > atual) for (let r = c.ri; r < c.ri + c.rowSpan; r++) alturas[r] += (necessario - atual) / c.rowSpan;
  });
  if (grade.some(linha => larguras.some((_, ci) => !linha[ci]))) throw new Error('Colunas incompletas no relatório. O PDF não foi enviado.');
  return { celulas, alturas, height: somar(alturas), lineHeight: alturaLinha, fontSize, cabecalho, grid: grade };
}

function desenharGrupo(ctx, grupo, larguras) {
  const { pdf, left } = ctx;
  grupo.celulas.forEach(c => {
    const x = left + somar(larguras.slice(0, c.ci));
    const y = ctx.y + somar(grupo.alturas.slice(0, c.ri));
    const altura = somar(grupo.alturas.slice(c.ri, c.ri + c.rowSpan));
    pdf.setFillColor(...(PALETA[c.fill] || (grupo.cabecalho ? PALETA.grey : [255, 255, 255])));
    pdf.setDrawColor(138, 148, 160);
    pdf.setLineWidth(.15);
    pdf.rect(x, y, c.width, altura, 'FD');
    if (c.lines.length) {
      pdf.setTextColor(20, 25, 30);
      pdf.setFont('helvetica', grupo.cabecalho ? 'bold' : 'normal');
      pdf.setFontSize(grupo.fontSize);
      const textoY = y + (altura - c.lines.length * grupo.lineHeight) / 2;
      pdf.text(c.lines, x + c.width / 2, textoY, { align: 'center', baseline: 'top', lineHeightFactor: 1.15 });
    }
  });
  ctx.y += grupo.height;
}

export function desenharTabela(ctx, tabela) {
  if (!tabela || !tabela.groups || !tabela.groups.length) return;
  const total = somar(tabela.weights);
  const larguras = tabela.weights.map(w => ctx.width * w / total);
  const cabecalho = prepararGrupo(ctx.pdf, tabela.head, larguras, true, tabela.fontSize);
  const grupos = tabela.groups.map(g => prepararGrupo(ctx.pdf, g, larguras, false, tabela.fontSize));
  if (ctx.y + cabecalho.height + grupos[0].height + (tabela.titulo ? 7 : 0) > ctx.bottom) ctx.nextPage();
  if (tabela.titulo) {
    ctx.pdf.setFont('helvetica', 'bold'); ctx.pdf.setFontSize(9);
    ctx.pdf.setTextColor(20, 25, 30); ctx.pdf.text(tabela.titulo, ctx.left, ctx.y + 4); ctx.y += 7;
  }
  desenharGrupo(ctx, cabecalho, larguras);
  for (const grupo of grupos) {
    if (ctx.y + grupo.height > ctx.bottom) { ctx.nextPage(); desenharGrupo(ctx, cabecalho, larguras); }
    if (ctx.y + grupo.height > ctx.bottom) {
      // Grupo excepcionalmente alto: repete os valores mesclados em cada linha.
      // Nenhum texto é descartado ou reduzido para caber em uma única página.
      for (const linha of grupo.grid) {
        const expandido = prepararGrupo(ctx.pdf, [linha.map(c => ({ text: c.text, fill: c.fill }))], larguras, false, tabela.fontSize);
        if (ctx.y + expandido.height > ctx.bottom) { ctx.nextPage(); desenharGrupo(ctx, cabecalho, larguras); }
        if (ctx.y + expandido.height > ctx.bottom) throw new Error('Um texto da tabela excede a página. O PDF não foi enviado.');
        desenharGrupo(ctx, expandido, larguras);
      }
    } else desenharGrupo(ctx, grupo, larguras);
  }
  ctx.y += 4;
}

export function escreverObservacoes(ctx, obs, titulo = 'OBS') {
  const { pdf } = ctx;
  const linhas = pdf.setFont('helvetica', 'normal').setFontSize(8).splitTextToSize(String(obs || ''), ctx.width - 4);
  if (ctx.y + 12 > ctx.bottom) ctx.nextPage();
  pdf.setFont('helvetica', 'bold'); pdf.text(`${titulo}:`, ctx.left, ctx.y + 4); ctx.y += 8;
  pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8);
  for (const linha of linhas) {
    if (ctx.y + 4 > ctx.bottom) { ctx.nextPage(); pdf.setFont('helvetica', 'bold'); pdf.text(`${titulo} (continuação):`, ctx.left, ctx.y + 4); ctx.y += 8; pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8); }
    pdf.text(linha, ctx.left + 2, ctx.y + 3); ctx.y += 4;
  }
  ctx.y += 5;
}

export function numerarPaginas(pdf, rodape) {
  const total = pdf.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    pdf.setPage(i); pdf.setFont('helvetica', 'normal'); pdf.setFontSize(7); pdf.setTextColor(90, 95, 100);
    const w = pdf.internal.pageSize.getWidth(), h = pdf.internal.pageSize.getHeight();
    pdf.text(String(rodape || ''), 10, h - 7);
    pdf.text(`Página ${i} de ${total}`, w - 10, h - 7, { align: 'right' });
  }
}

export async function carregarImagens(urls) {
  const entradas = await Promise.all(Object.entries(urls).map(async ([chave, url]) => {
    const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error('Não foi possível carregar uma imagem do relatório. O PDF não foi enviado.');
    return [chave, new Uint8Array(await res.arrayBuffer())];
  }));
  return Object.fromEntries(entradas);
}

export function inserirImagem(ctx, bytes, maxWidth, maxHeight, center = true) {
  const info = ctx.pdf.getImageProperties(bytes);
  const escala = Math.min(maxWidth / info.width, maxHeight / info.height);
  const largura = info.width * escala, altura = info.height * escala;
  if (ctx.y + altura > ctx.bottom) ctx.nextPage();
  const x = center ? ctx.left + (ctx.width - largura) / 2 : ctx.left;
  ctx.pdf.addImage(bytes, info.fileType, x, ctx.y, largura, altura);
  ctx.y += altura + 4;
}

export function bytesParaBase64(bytes) {
  const partes = [];
  for (let i = 0; i < bytes.length; i += 32768) partes.push(String.fromCharCode(...bytes.subarray(i, i + 32768)));
  return btoa(partes.join(''));
}

// A assinatura só é usada quando veio do armazenamento deste aplicativo.
export function assinaturaPermitida(url) {
  try {
    const alvo = new URL(url);
    return alvo.protocol === 'https:'
      && (alvo.hostname === 'base44.app' || alvo.hostname === 'media.base44.com' || alvo.hostname.endsWith('.supabase.co'))
      && alvo.pathname.includes('6932e02052a59cfe50d4ca00');
  } catch { return false; }
}