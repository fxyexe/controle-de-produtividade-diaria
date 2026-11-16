import { dataBrasiliaISO } from '@/components/secador/horariosTurno';

const numero = (valor) => {
  const limpo = String(valor ?? '').replace(/[^\d,.-]/g, '').replace(',', '.');
  if (!limpo) return null;
  const n = Number(limpo);
  return Number.isFinite(n) ? n : null;
};

// Monta o registro salvo no Arquivo Morto com todas as informações da folha.
export function montarFolhaSecador({ secador, equipe, operador, turno, linhas }) {
  if (!secador || !equipe) return null;
  const itens = linhas
    .filter((l) => String(l.especie || '').trim() || String(l.codigo || '').trim() || numero(l.m3) !== null)
    .map((l) => ({
      especie: l.especie || '',
      material: l.codigo || '',
      umidade: numero(l.umidade),
      espessura: numero(l.espessura),
      comprimento: numero(l.comprimento),
      largura: numero(l.largura),
      num_folhas_altura: numero(l.folhas_altura),
      desconto: numero(l.desconto),
      m3: numero(l.m3),
    }));
  const total = itens.reduce((acc, item) => acc + (item.m3 || 0), 0);
  return {
    data: dataBrasiliaISO(),
    secador,
    equipe,
    operador: operador || '',
    turno: turno || '',
    total_m3: Number(total.toFixed(4)),
    itens,
  };
}