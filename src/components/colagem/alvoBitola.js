// Faixas de espessura (bitola, em mm) → Alvo de gramatura (mín. à máx.)
// usadas no Controle de Cola (relatório de gramatura).
const FAIXAS = [
    { max: 2.0, alvo_min: 300, alvo_max: 330 }, // 1,2mm a 2,0mm
    { max: 2.9, alvo_min: 330, alvo_max: 350 }, // 2,2mm a 2,9mm
    { max: 3.6, alvo_min: 350, alvo_max: 370 }, // 3,0mm a 3,6mm
    { max: 4.0, alvo_min: 370, alvo_max: 400 }, // 3,7mm a 4,0mm
    { max: 5.4, alvo_min: 400, alvo_max: 450 }, // 4,1mm a 5,4mm
];

// Produto CDX: ignora a bitola e usa sempre esta faixa de Alvo.
export const ALVO_CDX = { alvo_min: 380, alvo_max: 400 };

export function temCDX(produto) {
    return /cdx/i.test(String(produto ?? ''));
}

// Aceita "1,2", "1.2", "1,2mm", "3,1 mm" etc.
export function alvoPorBitola(bitola) {
    const achado = String(bitola ?? '').match(/\d+(?:[.,]\d+)?/);
    if (!achado) return null;

    const mm = parseFloat(achado[0].replace(',', '.'));
    if (!Number.isFinite(mm) || mm < 1.2) return null;

    const faixa = FAIXAS.find((f) => mm <= f.max + 0.001);
    return faixa ? { alvo_min: faixa.alvo_min, alvo_max: faixa.alvo_max } : null;
}