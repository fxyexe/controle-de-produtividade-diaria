import { criarCodigoCompacto, lerCodigoCompacto } from '@/components/secador/codigoEtiquetaCompacto';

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
// EUCALIPTO trabalha sempre em 2,57 x 1,27 e o MIOLO SECO tem desconto de 30% (fator 0,7).
export const COMPRIMENTO_EUCALIPTO = 1.27;
export const FATOR_PINUS = 0.5;
export const FATOR_EUCALIPTO = 0.7;

export function larguraDaMedida(medida) {
  const dims = lerMedida(medida);
  return dims ? dims[0] : '';
}

// M³ sempre com exatamente 3 casas após a vírgula: 1,724 / 1,745 / 1,500.
export function formatarM3(valor) {
  const n = Number(String(valor).replace(',', '.'));
  if (!Number.isFinite(n)) return '';
  return n.toFixed(3).replace('.', ',');
}

export function calcularM3PorAltura(largura, comprimento, altura, fator = FATOR_PINUS) {
  const larg = Number(String(largura || '').replace(',', '.'));
  const alt = Number(String(altura || '').replace(',', '.'));
  if (!Number.isFinite(larg) || larg <= 0 || !Number.isFinite(alt) || alt <= 0) return '';
  return formatarM3(larg * comprimento * alt * fator);
}

// Largura e comprimento da medida (ex: "2,57X1,22" → largura 2,57 / comprimento 1,22).
export function dimensoesDaMedida(medida) {
  const dims = lerMedida(medida);
  if (!dims) return { largura: '', comprimento: '' };
  const fmt = (n) => String(n).replace('.', ',');
  return { largura: fmt(dims[0]), comprimento: fmt(dims[1]) };
}

export function calcularM3MioloSeco(largura, altura, comprimento = COMPRIMENTO_MIOLO_SECO, fator = FATOR_PINUS) {
  return calcularM3PorAltura(largura, comprimento, altura, fator);
}

export function calcularM3RetalhoCola(largura, altura) {
  return calcularM3PorAltura(largura, COMPRIMENTO_RETALHO_COLA, altura);
}

// Novas etiquetas usam 12 dígitos numéricos, compactados em pares pelo CODE128.
// O formato BR;PRODUTO;QUALIDADE;MEDIDA;ESPESSURA;M³ continua aceito para etiquetas antigas.
const CODIGO_PRODUTO = { CAPA: 'CAPA', 'MIOLO COLA': 'MC', 'MIOLO SECO': 'MS' };
const PRODUTO_CODIGO = { CAPA: 'CAPA', MC: 'MIOLO COLA', MS: 'MIOLO SECO' };

export function montarDadosEtiqueta({ produto, qualidade, medida, espessura, m3 }) {
  const nome = String(produto || '').toUpperCase();
  const qual = abreviarQualidade(qualidade);
  const codigo = criarCodigoCompacto({ produto: nome, qualidade: qual, medida, espessura, m3 }) || [
    'BR',
    CODIGO_PRODUTO[nome] || nome.replace(/\s+/g, ''),
    qual,
    String(medida || '').replace(/\s+/g, ''),
    String(espessura || '').replace(',', '.'),
    String(m3 || ''),
  ].join(';');
  return { qualidade: [nome, qual].filter(Boolean).join(' '), codigo };
}

// Lê o código de barras impresso na etiqueta. Devolve null se não for reconhecido.
export function lerCodigoEtiqueta(codigo) {
  const bruto = String(codigo || '').trim();
  const compacto = lerCodigoCompacto(bruto);
  if (compacto) return compacto;
  const partes = bruto.split(';');
  if (partes.length !== 6 || partes[0].toUpperCase() !== 'BR') return null;
  const [, prod, qual, medida, esp, m3] = partes;
  const volume = Number(String(m3).replace(',', '.'));
  if (!prod || !medida || !Number.isFinite(volume)) return null;
  return {
    codigo: bruto,
    produto: PRODUTO_CODIGO[prod.toUpperCase()] || prod,
    qualidade: qual || '',
    medida,
    espessura: esp,
    m3: volume,
  };
}