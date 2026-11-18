// Formato 91: produto, qualidade, medida, espessura e volume em milésimos de M³.
// IDs impressos são permanentes: nunca reordenar estas listas, apenas acrescentar.
const PRODUTOS = [
  { nome: 'CAPA', medidas: ['2,57X1,30', '2,52X1,28', '2,32X1,62', '2,91X1,30', '2,57X0,95', '2,57X1,27'] },
  { nome: 'MIOLO COLA', medidas: ['1,30X1,29', '1,28X1,26', '2,91X1,30', '1,30X2,44RW', '1,28X2,44RW', '2,91X2,44RW'] },
  { nome: 'MIOLO SECO', medidas: ['2,57X1,22', '2,52X1,22', '2,32X1,22', '2,91X1,22', '2,57X1,27'] },
];
const QUALIDADES = ['', 'AZUL', 'C', 'CDX', 'A'];
const ESPESSURAS = ['1.8', '2.2', '3.1', '3.3', '3.8', '4.0', '2.6', '3.0', '3.5'];

export function criarCodigoCompacto({ produto, qualidade, medida, espessura, m3 }) {
  const p = PRODUTOS.findIndex((item) => item.nome === produto);
  const q = QUALIDADES.indexOf(qualidade);
  const m = PRODUTOS[p]?.medidas.indexOf(String(medida || '').replace(/\s+/g, '').toUpperCase()) ?? -1;
  const e = ESPESSURAS.findIndex((valor) => Number(valor) === Number(String(espessura).replace(',', '.')));
  const volume = Math.round(Number(String(m3).replace(',', '.')) * 1000);
  if ([p, q, m, e].some((id) => id < 0 || id > 9) || (p !== 0 && q !== 0)) return null;
  if (!Number.isSafeInteger(volume) || volume < 0 || volume > 999999) return null;
  return `91${p + 1}${q}${m}${e}${String(volume).padStart(6, '0')}`;
}

export function lerCodigoCompacto(codigo) {
  if (!/^91[123]\d{9}$/.test(codigo)) return null;
  const produto = PRODUTOS[Number(codigo[2]) - 1];
  const qualidade = QUALIDADES[Number(codigo[3])];
  const medida = produto.medidas[Number(codigo[4])];
  const espessura = ESPESSURAS[Number(codigo[5])];
  if (qualidade === undefined || !medida || !espessura || (produto.nome !== 'CAPA' && qualidade)) return null;
  return { codigo, produto: produto.nome, qualidade, medida, espessura, m3: Number(codigo.slice(6)) / 1000 };
}