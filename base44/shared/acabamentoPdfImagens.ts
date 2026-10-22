const BASE = 'https://media.base44.com/images/public/6932e02052a59cfe50d4ca00/';
const LOGO = BASE + 'a12e97d1f_brasnile.jpg';
export async function carregarImagensAcabamento(folha, base44) {
  const urls = { logo: LOGO };
  if (folha.assinatura_url) {
    if (!folha.assinatura_url.startsWith('https://')) {
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: folha.assinatura_url, expires_in: 300 });
      if (!signed_url) throw new Error('Não foi possível acessar a assinatura privada.');
      urls.assinatura = signed_url;
    } else {
      const url = new URL(folha.assinatura_url);
      const permitido = url.protocol === 'https:' && (url.hostname === 'base44.app' || url.hostname === 'media.base44.com' || url.hostname.endsWith('.supabase.co')) && url.pathname.includes('6932e02052a59cfe50d4ca00');
      if (!permitido) throw new Error('A assinatura não está no armazenamento deste aplicativo.');
      urls.assinatura = folha.assinatura_url;
    }
  }
  if (folha.tipo === 'produto_acabado') {
    if (folha.data >= '2026-09-24') urls.referencia = BASE + 'd82743634_image.png';
    else ['54416a71b_image.png', '9238cebca_image.png', '9d5b18c81_image.png', 'd4646d941_image.png', 'de5f88fde_image.png'].forEach((name, i) => { urls[`carimbo${i}`] = BASE + name; });
  }
  const entries = await Promise.all(Object.entries(urls).map(async ([key, url]) => {
    const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`Não foi possível carregar ${key === 'assinatura' ? 'a assinatura' : 'uma imagem do relatório'}. O PDF não foi enviado.`);
    const bytes = new Uint8Array(await res.arrayBuffer());
    return [key, bytes];
  }));
  return Object.fromEntries(entries);
}
export function inserirImagemAcabamento(ctx, bytes, maxWidth, maxHeight, center = true) {
  const info = ctx.pdf.getImageProperties(bytes);
  const scale = Math.min(maxWidth / info.width, maxHeight / info.height);
  const width = info.width * scale, height = info.height * scale;
  if (ctx.y + height > ctx.bottom) ctx.nextPage();
  const x = center ? ctx.left + (ctx.width - width) / 2 : ctx.left;
  ctx.pdf.addImage(bytes, info.fileType, x, ctx.y, width, height);
  ctx.y += height + 4;
}