// Abreviações usadas na etiqueta: AZULADA vira AZUL, etc.
const ABREVIACOES = { AZULADA: 'AZUL', FALLDOWN: 'FALL', 'SHOP GRADE': 'SHOP' };

export function abreviarQualidade(qualidade) {
  if (!qualidade) return '';
  const chave = String(qualidade).toUpperCase();
  return ABREVIACOES[chave] || String(qualidade);
}

// Monta a descrição (ex: "CAPA C"), a qualidade curta (ex: "C") e o código de
// barras único daquele produto (mesma combinação = mesmo código).
export function montarDadosEtiqueta({ produto, qualidade, medida, espessura }) {
  const nome = String(produto || '').toUpperCase();
  const qual = abreviarQualidade(qualidade);
  const descricao = [nome, qual].filter(Boolean).join(' ');
  const codigo = [
    'BR',
    nome.replace(/\s+/g, ''),
    qual,
    String(medida || '').replace(/\s+/g, ''),
    String(espessura || '').replace(',', '.'),
  ].filter(Boolean).join('-');
  return { descricao, qualidade: qual, codigo };
}