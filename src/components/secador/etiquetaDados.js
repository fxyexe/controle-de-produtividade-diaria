// Abreviações usadas na etiqueta: AZULADA vira AZUL, etc.
const ABREVIACOES = { AZULADA: 'AZUL', FALLDOWN: 'FALL', 'SHOP GRADE': 'SHOP' };

export function abreviarQualidade(qualidade) {
  if (!qualidade) return '';
  const chave = String(qualidade).toUpperCase();
  return ABREVIACOES[chave] || String(qualidade);
}

// Converte "2,57X1,30" em [2.57, 1.3]
function lerMedida(medida) {
  const partes = String(medida || '')
    .toLowerCase()
    .split('x')
    .map((p) => Number(p.replace(',', '.').replace(/[^\d.]/g, '')))
    .filter((n) => Number.isFinite(n) && n > 0);
  return partes.length === 2 ? partes : null;
}

// M³ = (espessura/1000) × comprimento × largura × peças, arredondado em 3 casas.
export function calcularM3(medida, espessura, quantidadePecas) {
  const dims = lerMedida(medida);
  const esp = Number(String(espessura || '').replace(',', '.'));
  const qtd = Number(quantidadePecas);
  if (!dims || !Number.isFinite(esp) || esp <= 0 || !Number.isFinite(qtd) || qtd <= 0) return '';
  const m3 = (esp / 1000) * dims[0] * dims[1] * qtd;
  return m3.toFixed(3).replace('.', ',');
}

// MIOLO SECO e RW (retalho do MIOLO COLA): M³ = largura × comprimento × altura − 50%.
// A altura é digitada no resumo no lugar da quantidade; a espessura não entra.
export const COMPRIMENTO_MIOLO_SECO = 1.22;
export const COMPRIMENTO_RETALHO_COLA = 2.44;

export function larguraDaMedida(medida) {
  const dims = lerMedida(medida);
  return dims ? dims[0] : '';
}

export function calcularM3PorAltura(largura, comprimento, altura) {
  const larg = Number(String(largura || '').replace(',', '.'));
  const alt = Number(String(altura || '').replace(',', '.'));
  if (!Number.isFinite(larg) || larg <= 0 || !Number.isFinite(alt) || alt <= 0) return '';
  const m3 = larg * comprimento * alt * 0.5;
  // Até 5 casas, sem zeros sobrando (mínimo 3 casas): 1,72447 / 1,7446 / 1,500
  const texto = m3.toFixed(5).replace(/(\.\d{3}\d*?)0+$/, '$1').replace(/\.$/, '');
  return texto.replace('.', ',');
}

export function calcularM3MioloSeco(largura, altura) {
  return calcularM3PorAltura(largura, COMPRIMENTO_MIOLO_SECO, altura);
}

export function calcularM3RetalhoCola(largura, altura) {
  return calcularM3PorAltura(largura, COMPRIMENTO_RETALHO_COLA, altura);
}

// Monta a qualidade exibida (ex: "CAPA C", "CAPA AZUL") e o código de barras
// único daquele produto (mesma combinação = mesmo código).
export function montarDadosEtiqueta({ produto, qualidade, medida, espessura }) {
  const nome = String(produto || '').toUpperCase();
  const qual = abreviarQualidade(qualidade);
  const codigo = [
    'BR',
    nome.replace(/\s+/g, ''),
    qual,
    String(medida || '').replace(/\s+/g, ''),
    String(espessura || '').replace(',', '.'),
  ].filter(Boolean).join('-');
  return { qualidade: [nome, qual].filter(Boolean).join(' '), codigo };
}