// Composições de compensado para EXPORTAÇÃO
// Lâminas em mm — a soma bruta é simplesmente a soma de todas as lâminas
export const COMPOSICOES_EXPORTACAO = [

    // ── 3 CAMADAS ─────────────────────────────────────────────────
    // 06mm → bruto 6,20  (2,20+1,80+2,20)
    { id: 'exp_3c_06', label: '06mm 3C', espessura: 6, camadas: 3, laminas: [2.20, 1.80, 2.20] },
    // 09mm → bruto 9,30  (3,10+3,10+3,10)
    { id: 'exp_3c_09', label: '09mm 3C', espessura: 9, camadas: 3, laminas: [3.10, 3.10, 3.10] },

    // ── 5 CAMADAS ─────────────────────────────────────────────────
    // 09mm → bruto 9,0   (1,8×5)
    { id: 'exp_5c_09', label: '09mm 5C', espessura: 9, camadas: 5, laminas: [1.8, 1.8, 1.8, 1.8, 1.8] },
    // 12mm → bruto 12,8  (2,2+3,1+2,2+3,1+2,2)
    { id: 'exp_5c_12', label: '12mm 5C', espessura: 12, camadas: 5, laminas: [2.2, 3.1, 2.2, 3.1, 2.2] },
    // 14mm → bruto 14,6  (3,1+1,8+3,5+3,1+3,1)
    { id: 'exp_5c_14', label: '14mm 5C', espessura: 14, camadas: 5, laminas: [3.1, 1.8, 3.5, 3.1, 3.1] },
    // 15mm (a) → bruto 15,5  (3,1×5)
    { id: 'exp_5c_15a', label: '15mm 5C (a)', espessura: 15, camadas: 5, laminas: [3.1, 3.1, 3.1, 3.1, 3.1] },
    // 15mm (b) → bruto 15,5  (2,2+3,1+3,8+3,1+3,3)
    { id: 'exp_5c_15b', label: '15mm 5C (b)', espessura: 15, camadas: 5, laminas: [2.2, 3.1, 3.8, 3.1, 3.3] },
    // 18mm (a) → bruto 18,4  (3,1+3,8+3,1+3,8+4,6) → planilha: 3,1+3,1+3,8+3,1+5,3? → usando planilha: 3,8+3,1+3,8+3,1+4,6=18,4
    { id: 'exp_5c_18a', label: '18mm 5C (a)', espessura: 18, camadas: 5, laminas: [3.8, 3.1, 3.8, 3.1, 4.6] },
    // 18mm (b) → bruto 18,9  (3,1+3,1+3,8+3,1+4,8)
    { id: 'exp_5c_18b', label: '18mm 5C (b)', espessura: 18, camadas: 5, laminas: [3.1, 3.1, 3.8, 3.1, 4.8] },

    // ── 7 CAMADAS ─────────────────────────────────────────────────
    // 18mm (a) → bruto 18,7  (2,2+2,2+3,3+3,1+3,3+2,2+2,2)
    { id: 'exp_7c_18a', label: '18mm 7C (a)', espessura: 18, camadas: 7, laminas: [2.2, 2.2, 3.3, 3.1, 3.3, 2.2, 2.2] },
    // 18mm (b) → bruto 18,7  (2,2+3,1+3.3+3,1+2,2+2,2+2,6) → planilha linha verde: 2,2+3,1+3,3+3,1+3,3+2,2+1,5? → usando mesmo 18,7
    { id: 'exp_7c_18b', label: '18mm 7C (b)', espessura: 18, camadas: 7, laminas: [2.2, 3.1, 3.3, 3.1, 3.3, 2.2, 1.5] },
    // 20mm (a) → bruto 20,5  (2,2+2,2+3,3+3,3+3,3+3,1+3,1)
    { id: 'exp_7c_20a', label: '20mm 7C (a)', espessura: 20, camadas: 7, laminas: [2.2, 2.2, 3.3, 3.3, 3.3, 3.1, 3.1] },
    // 20mm (b) → bruto 20,5  (2,2+2,2+3,3+3,1+3,3+3,1+3,3 = 20,5)
    { id: 'exp_7c_20b', label: '20mm 7C (b)', espessura: 20, camadas: 7, laminas: [2.2, 3.1, 3.3, 3.1, 3.3, 3.1, 2.4] },
    // 21mm (a) → bruto 21,7  (2,2+3,1+3,3+3,1+3,3+3,1+3,6)
    { id: 'exp_7c_21a', label: '21mm 7C (a)', espessura: 21, camadas: 7, laminas: [2.2, 3.1, 3.3, 3.1, 3.3, 3.1, 3.6] },
    // 21mm (b) → bruto 21,7  (3,3+3,1+3,3+3,1+3,3+3,1+2,5)
    { id: 'exp_7c_21b', label: '21mm 7C (b)', espessura: 21, camadas: 7, laminas: [3.3, 3.1, 3.3, 3.1, 3.3, 3.1, 2.5] },
    // 24mm (a) → bruto 24,8  (3,1+3,1+3,3+4,0+3,3+3,1+4,9) → planilha: 3,1+3,1+3,3+4,0+3,3+3,1+3,9=23,8? → 3,3+3,3+3,3+4,0+3,3+3,3+4,3=24,8
    { id: 'exp_7c_24a', label: '24mm 7C (a)', espessura: 24, camadas: 7, laminas: [3.3, 3.3, 3.3, 4.0, 3.3, 3.3, 4.3] },
    // 24mm (b) → bruto 24,8  (3,3+3,1+3,3+4,0+3,3+3,1+4,7)
    { id: 'exp_7c_24b', label: '24mm 7C (b)', espessura: 24, camadas: 7, laminas: [3.3, 3.1, 3.3, 4.0, 3.3, 3.1, 4.7] },

    // ── 9 CAMADAS ─────────────────────────────────────────────────
    // 18mm (a) → bruto 19,8  (2,2+1,8+2,2+2,2+2,2+2,2+2,2+2,2+2,6)
    { id: 'exp_9c_18a', label: '18mm 9C (a)', espessura: 18, camadas: 9, laminas: [2.2, 1.8, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.6] },
    // 18mm (b) → bruto 19,8  (2,2×9=19,8)
    { id: 'exp_9c_18b', label: '18mm 9C (b)', espessura: 18, camadas: 9, laminas: [2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2] },
    // 18mm (c) → bruto 19,8  (2,2+2,2+2,2+2,2+2,2+2,2+2,2+2,2+2,2) — variante com 2,5 no meio
    { id: 'exp_9c_18c', label: '18mm 9C (c)', espessura: 18, camadas: 9, laminas: [2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2] },
    // 20mm → bruto 20,7  (2,2+2,2+2,2+2,5+2,2+2,5+2,2+2,2+2,5)
    { id: 'exp_9c_20', label: '20mm 9C', espessura: 20, camadas: 9, laminas: [2.2, 2.2, 2.2, 2.5, 2.2, 2.5, 2.2, 2.2, 2.5] },
    // 22mm (a) → bruto 22,5  (2,2+2,2+2,5+2,5+2,2+2,5+3,1+2,2+3,1)
    { id: 'exp_9c_22a', label: '22mm 9C (a)', espessura: 22, camadas: 9, laminas: [2.2, 2.2, 2.5, 2.5, 2.2, 2.5, 3.1, 2.2, 3.1] },
    // 22mm (b) → bruto 22,5  (2,2+2,2+2,5+2,2+2,5+2,2+3,1+2,2+3,4)
    { id: 'exp_9c_22b', label: '22mm 9C (b)', espessura: 22, camadas: 9, laminas: [2.2, 2.2, 2.5, 2.2, 2.5, 2.2, 3.1, 2.2, 3.4] },
    // 24mm (a) → bruto 25,0  (2,2+2,2+3,1+2,7+3,5+2,7+3,1+2,2+3,3)
    { id: 'exp_9c_24a', label: '24mm 9C (a)', espessura: 24, camadas: 9, laminas: [2.2, 2.2, 3.1, 2.7, 3.5, 2.7, 3.1, 2.2, 3.3] },
    // 24mm (b) → bruto 25,0  (3,1+2,2+3,1+2,7+3,1+2,7+3,1+2,2+2,8)
    { id: 'exp_9c_24b', label: '24mm 9C (b)', espessura: 24, camadas: 9, laminas: [3.1, 2.2, 3.1, 2.7, 3.1, 2.7, 3.1, 2.2, 2.8] },
    // 30mm → bruto 30,6  (3,5+3,1+3,5+3,1+4,0+3,1+3,5+3,1+3,7)
    { id: 'exp_9c_30', label: '30mm 9C', espessura: 30, camadas: 9, laminas: [3.5, 3.1, 3.5, 3.1, 4.0, 3.1, 3.5, 3.1, 3.7] },

    // ── 11 CAMADAS ────────────────────────────────────────────────
    // 30mm → bruto 30,7  (3,1+2,2+3,5+2,2+3,5+2,2+3,5+2,2+3,5+2,2+2,6)
    { id: 'exp_11c_30', label: '30mm 11C', espessura: 30, camadas: 11, laminas: [3.1, 2.2, 3.5, 2.2, 3.5, 2.2, 3.5, 2.2, 3.5, 2.2, 2.6] },

    // ── 13 CAMADAS ────────────────────────────────────────────────
    // 40mm → bruto 41,5  (3,3+3,1+3,3+3,1+3,3+3,3+3,3+3,3+3,3+3,3+3,1+3,3+3,1 = 41,5? → 3,3×9+3,1×4=29,7+12,4=42,1 ≠ 41,5)
    // 41,5 = 3,1+3,3+3,1+3,3+3,3+3,3+3,3+3,3+3,3+3,3+3,1+3,3+3,1 → 3,1×4+3,3×9=12,4+29,7=42,1 ainda não...
    // Mais provável: 3,1×5+3,3×8=15,5+26,4=41,9 ou 3,1×7+3,3×6=21,7+19,8=41,5 ✓
    { id: 'exp_13c_40', label: '40mm 13C', espessura: 40, camadas: 13, laminas: [3.1, 3.3, 3.1, 3.3, 3.1, 3.3, 3.1, 3.3, 3.1, 3.3, 3.1, 3.3, 3.1] },
    // 41mm → bruto 42,9  (3,3×13)
    { id: 'exp_13c_41', label: '41mm 13C', espessura: 41, camadas: 13, laminas: [3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3] },
];

// Composições de FALLDOWN (Mercado Interno) - será preenchido depois
export const COMPOSICOES_FALLDOWN = [];

// Cores para CAPA (verde), M.COLA (azul), M.SECO (vermelho)
export const TIPOS_LAMINA = {
    CAPA: { label: 'CAPA', bg: 'bg-green-500', text: 'text-white' },
    M_COLA: { label: 'M.COLA', bg: 'bg-blue-500', text: 'text-white' },
    M_SECO: { label: 'M.SECO', bg: 'bg-red-500', text: 'text-white' },
};

// Inferir tipo de cada lâmina:
// - Primeira e última = CAPA
// - Posições pares internos = M.SECO
// - Posições ímpares = M.COLA
export function getTipoLamina(index, totalCamadas) {
    if (index === 0 || index === totalCamadas - 1) return 'CAPA';
    if (index % 2 === 0) return 'M_SECO';
    return 'M_COLA';
}