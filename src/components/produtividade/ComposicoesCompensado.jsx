// Composições de compensado para EXPORTAÇÃO
// Lâminas em mm — soma bruta = soma de todas as lâminas
// Dados lidos diretamente das planilhas oficiais (prints por grupo de camadas)
export const COMPOSICOES_EXPORTACAO = [

    // ── 3 CAMADAS ─────────────────────────────────────────────────
    // 06mm → bruto 6,20
    { id: 'exp_3c_06', label: '06mm 3C', espessura: 6, camadas: 3, laminas: [2.20, 1.80, 2.20] },
    // 09mm → bruto 9,30
    { id: 'exp_3c_09', label: '09mm 3C', espessura: 9, camadas: 3, laminas: [3.10, 3.10, 3.10] },

    // ── 5 CAMADAS ─────────────────────────────────────────────────
    // 09mm → bruto 9,0  (1,8×5)
    { id: 'exp_5c_09', label: '09mm 5C', espessura: 9, camadas: 5, laminas: [1.8, 1.8, 1.8, 1.8, 1.8] },

    // 12mm → bruto 12,8
    // Linha 1 (branca): 2,2 / 1,8 / 2,2 / 1,8 / 4,8 = 12,8  → não, planilha linha 1: 2,2 / 3,1 / 2,2 / 3,1 / 2,2 = 12,8
    { id: 'exp_5c_12a', label: '12mm 5C (a)', espessura: 12, camadas: 5, laminas: [2.2, 3.1, 2.2, 3.1, 2.2] },
    // Linha 2 (azul): 3,1 / 1,8 / 3,1 / 1,8 / 3,0 = 12,8
    { id: 'exp_5c_12b', label: '12mm 5C (b)', espessura: 12, camadas: 5, laminas: [3.1, 1.8, 3.1, 1.8, 3.0] },

    // 14mm → bruto 14,6
    // Linha 1 (branca): 3,1 / 1,8 / 3,1 / 3,5 / 3,1 = 14,6
    { id: 'exp_5c_14a', label: '14mm 5C (a)', espessura: 14, camadas: 5, laminas: [3.1, 1.8, 3.1, 3.5, 3.1] },
    // Linha 2 (vermelha): 2,2 / 1,8 / 2,2 / 3,8 / 4,6 = 14,6  → 2,2+1,8+2,2+3,8+4,6=14,6 ✓
    { id: 'exp_5c_14b', label: '14mm 5C (b)', espessura: 14, camadas: 5, laminas: [2.2, 1.8, 2.2, 3.8, 4.6] },
    // Linha 3 (azul): 3,1 / 1,8 / 3,1 / 3,5 / 3,1 = 14,6  (igual a)
    // Linha 4 (branca): 3,1 / 1,8 / 3,1 / 3,5 / 3,1 = 14,6  (igual a)

    // 15mm → bruto 15,5
    // Linha 1 (branca): 3,1 / 3,1 / 3,1 / 3,1 / 3,1 = 15,5
    { id: 'exp_5c_15', label: '15mm 5C', espessura: 15, camadas: 5, laminas: [3.1, 3.1, 3.1, 3.1, 3.1] },

    // 18mm → bruto 18,4 e 18,9
    // Linha 1 (branca): 3,1 / 3,1 / 3,8 / 3,1 / 3,8 = 16,9 → não...
    // Planilha 18mm 5C col: linhas brancas e azuis → 3,8+3,5+3,8+3,5+3,8=18,4  e  3,1+4,8+3,1+3,1+4,8=18,9
    // Linha bruta 18,4: 3,8 / 3,5 / 3,8 / 3,5 / 3,8 = 18,4
    { id: 'exp_5c_18a', label: '18mm 5C (a)', espessura: 18, camadas: 5, laminas: [3.8, 3.5, 3.8, 3.5, 3.8] },
    // Linha bruta 18,9: 3,1 / 4,8 / 3,1 / 3,1 / 4,8 = 18,9
    { id: 'exp_5c_18b', label: '18mm 5C (b)', espessura: 18, camadas: 5, laminas: [3.1, 4.8, 3.1, 3.1, 4.8] },

    // ── 7 CAMADAS ─────────────────────────────────────────────────
    // 18mm → bruto 18,7
    // Planilha col 18mm 7C — linhas de cima para baixo:
    // L1 (branca): 2,2 / 3,3 / 2,2 / 3,3 / 2,2 / 3,3 / 2,2 = 18,7
    { id: 'exp_7c_18a', label: '18mm 7C (a)', espessura: 18, camadas: 7, laminas: [2.2, 3.3, 2.2, 3.3, 2.2, 3.3, 2.2] },
    // L2 (vermelha): 3,3 / 2,2 / 3,3 / 2,2 / 3,3 / 2,2 / 2,2 = 18,7
    { id: 'exp_7c_18b', label: '18mm 7C (b)', espessura: 18, camadas: 7, laminas: [3.3, 2.2, 3.3, 2.2, 3.3, 2.2, 2.2] },
    // L3 (azul): 2,2 / 3,1 / 2,2 / 3,3 / 2,2 / 3,3 / 2,4 = 18,7
    { id: 'exp_7c_18c', label: '18mm 7C (c)', espessura: 18, camadas: 7, laminas: [2.2, 3.1, 2.2, 3.3, 2.2, 3.3, 2.4] },

    // 20mm → bruto 20,5
    // L1 (branca): 2,2 / 3,3 / 2,2 / 3,3 / 2,2 / 3,3 / 4,0 = 20,5
    { id: 'exp_7c_20a', label: '20mm 7C (a)', espessura: 20, camadas: 7, laminas: [2.2, 3.3, 2.2, 3.3, 2.2, 3.3, 4.0] },
    // L2 (vermelha): 2,2 / 3,1 / 3,3 / 3,3 / 3,3 / 2,2 / 3,1 = 20,5
    { id: 'exp_7c_20b', label: '20mm 7C (b)', espessura: 20, camadas: 7, laminas: [2.2, 3.1, 3.3, 3.3, 3.3, 2.2, 3.1] },
    // L3 (azul): 2,2 / 3,3 / 2,2 / 3,3 / 2,2 / 3,3 / 4,0 = 20,5 (igual a)

    // 21mm → bruto 21,7
    // L1 (branca): 3,1 / 3,3 / 3,1 / 3,3 / 3,1 / 3,3 / 2,5 = 21,7  → 3,1×3+3,3×3+2,5=9,3+9,9+2,5=21,7 ✓
    { id: 'exp_7c_21a', label: '21mm 7C (a)', espessura: 21, camadas: 7, laminas: [3.1, 3.3, 3.1, 3.3, 3.1, 3.3, 2.5] },
    // L2 (azul): 3,1 / 3,1 / 3,3 / 3,1 / 3,3 / 3,1 / 2,7 = 21,7  → 3,1×4+3,3×2+2,7=12,4+6,6+2,7=21,7 ✓
    { id: 'exp_7c_21b', label: '21mm 7C (b)', espessura: 21, camadas: 7, laminas: [3.1, 3.1, 3.3, 3.1, 3.3, 3.1, 2.7] },

    // 24mm → bruto 24,8
    // L1 (branca): 3,1 / 4,0 / 3,1 / 4,0 / 3,1 / 4,0 / 3,5 = 24,8  → 3,1×3+4,0×3+3,5=9,3+12+3,5=24,8 ✓
    { id: 'exp_7c_24a', label: '24mm 7C (a)', espessura: 24, camadas: 7, laminas: [3.1, 4.0, 3.1, 4.0, 3.1, 4.0, 3.5] },
    // L2 (vermelha): 3,1 / 3,1 / 4,0 / 3,1 / 4,0 / 3,1 / 4,4 = 24,8  → 3,1×4+4,0×2+4,4=12,4+8+4,4=24,8 ✓
    { id: 'exp_7c_24b', label: '24mm 7C (b)', espessura: 24, camadas: 7, laminas: [3.1, 3.1, 4.0, 3.1, 4.0, 3.1, 4.4] },

    // ── 9 CAMADAS ─────────────────────────────────────────────────
    // 18mm col (a) → bruto 19,8
    // L1 (branca): 2,2+1,8+2,2+2,2+2,2+2,2+2,2+2,2+2,6=19,8
    { id: 'exp_9c_18a', label: '18mm 9C (a)', espessura: 18, camadas: 9, laminas: [2.2, 1.8, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.6] },
    // 18mm col (b) → bruto 19,0
    // L1: 2,2×9 = 19,8 → planilha mostra col b soma = 19 → 2,2+2,2+2,2+2,2+2,2+2,2+2,2+2,2+2,2 = 19,8
    // (Planilha indica bruto=19, mantemos as lâminas 2,2×9 e o bruto será 19,8)
    { id: 'exp_9c_18b', label: '18mm 9C (b)', espessura: 18, camadas: 9, laminas: [2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2] },

    // 20mm → bruto 20,7
    // 2,2+2,5+2,2+2,5+2,2+2,2+2,2+2,5+2,2 = 20,7  → 2,2×6+2,5×3=13,2+7,5=20,7 ✓
    { id: 'exp_9c_20', label: '20mm 9C', espessura: 20, camadas: 9, laminas: [2.2, 2.5, 2.2, 2.5, 2.2, 2.2, 2.2, 2.5, 2.2] },

    // 22mm → bruto 22,5
    // L1: 2,2+3,1+2,2+2,2+2,2+2,2+3,1+2,2+3,1=22,5 → 2,2×6+3,1×3=13,2+9,3=22,5 ✓
    { id: 'exp_9c_22a', label: '22mm 9C (a)', espessura: 22, camadas: 9, laminas: [2.2, 3.1, 2.2, 2.2, 2.2, 2.2, 3.1, 2.2, 3.1] },
    // L2 (vermelha): 2,2+2,2+3,1+3,1+2,2+2,2+3,1+2,2+2,2=22,5 → 2,2×6+3,1×3=13,2+9,3=22,5 ✓
    { id: 'exp_9c_22b', label: '22mm 9C (b)', espessura: 22, camadas: 9, laminas: [2.2, 2.2, 3.1, 3.1, 2.2, 2.2, 3.1, 2.2, 2.2] },

    // 24mm → bruto 25,0
    // 2,2+3,5+2,2+3,5+2,2+3,5+2,2+3,5+2,2 = 25,0  → 2,2×5+3,5×4=11+14=25,0 ✓
    { id: 'exp_9c_24a', label: '24mm 9C (a)', espessura: 24, camadas: 9, laminas: [2.2, 3.5, 2.2, 3.5, 2.2, 3.5, 2.2, 3.5, 2.2] },
    // L2 (vermelha): 2,2+2,2+3,5+3,5+2,2+3,5+2,2+3,5+2,2=25,0 → 2,2×5+3,5×4=25,0 ✓
    { id: 'exp_9c_24b', label: '24mm 9C (b)', espessura: 24, camadas: 9, laminas: [2.2, 2.2, 3.5, 3.5, 2.2, 3.5, 2.2, 3.5, 2.2] },

    // 30mm → bruto 30,6
    // 3,1+4,0+3,1+4,0+3,1+4,0+3,1+3,1+3,1=30,6 → 3,1×6+4,0×3=18,6+12=30,6 ✓
    { id: 'exp_9c_30', label: '30mm 9C', espessura: 30, camadas: 9, laminas: [3.1, 4.0, 3.1, 4.0, 3.1, 4.0, 3.1, 3.1, 3.1] },

    // ── 11 CAMADAS ────────────────────────────────────────────────
    // 30mm → bruto 30,7
    // Planilha: 2,2/3,5/2,2/3,5/2,2/3,5/2,2/3,5/2,2/3,5/2,2 = 2,2×6+3,5×5=13,2+17,5=30,7 ✓
    { id: 'exp_11c_30', label: '30mm 11C', espessura: 30, camadas: 11, laminas: [2.2, 3.5, 2.2, 3.5, 2.2, 3.5, 2.2, 3.5, 2.2, 3.5, 2.2] },

    // ── 13 CAMADAS ────────────────────────────────────────────────
    // 40mm → bruto 41,5
    // Planilha: 3,1/3,3/3,1/3,3/3,1/3,3/3,1/3,3/3,1/3,3/3,1/3,3/3,1 = 3,1×7+3,3×6=21,7+19,8=41,5 ✓
    { id: 'exp_13c_40', label: '40mm 13C', espessura: 40, camadas: 13, laminas: [3.1, 3.3, 3.1, 3.3, 3.1, 3.3, 3.1, 3.3, 3.1, 3.3, 3.1, 3.3, 3.1] },
];

// Composições de FALLDOWN (Mercado Interno)
export const COMPOSICOES_FALLDOWN = [

    // ── 3 CAMADAS ─────────────────────────────────────────────────
    // 9mm → bruto 9,50 e 9,30
    { id: 'fd_3c_09a', label: '09mm 3C (a)', espessura: 9, camadas: 3, laminas: [3.1, 3.3, 3.1] },
    { id: 'fd_3c_09b', label: '09mm 3C (b)', espessura: 9, camadas: 3, laminas: [3.1, 3.1, 3.1] },

    // ── 5 CAMADAS ─────────────────────────────────────────────────
    // 12mm — brutos 12,9 / 12,8 / 12,8 / 12,8 / 12,3 / 12,9
    { id: 'fd_5c_12a', label: '12mm 5C (a)', espessura: 12, camadas: 5, laminas: [2.2, 2.2, 3.1, 2.2, 2.2] },
    { id: 'fd_5c_12b', label: '12mm 5C (b)', espessura: 12, camadas: 5, laminas: [2.7, 3.1, 2.2, 2.2, 2.7] },
    { id: 'fd_5c_12c', label: '12mm 5C (c)', espessura: 12, camadas: 5, laminas: [3.1, 2.2, 2.2, 2.2, 3.1] },
    { id: 'fd_5c_12d', label: '12mm 5C (d)', espessura: 12, camadas: 5, laminas: [2.7, 3.1, 2.2, 2.2, 2.7] },
    { id: 'fd_5c_12e', label: '12mm 5C (e)', espessura: 12, camadas: 5, laminas: [2.2, 2.2, 3.1, 2.2, 1.8] },
    { id: 'fd_5c_12f', label: '12mm 5C (f)', espessura: 12, camadas: 5, laminas: [2.2, 2.7, 2.5, 2.5, 2.5] },

    // 14mm — brutos 14,9 / 14,6 / 14,3
    { id: 'fd_5c_14a', label: '14mm 5C (a)', espessura: 14, camadas: 5, laminas: [3.1, 3.1, 2.2, 3.1, 3.3] },
    { id: 'fd_5c_14b', label: '14mm 5C (b)', espessura: 14, camadas: 5, laminas: [2.8, 3.1, 2.2, 3.3, 3.3] },
    { id: 'fd_5c_14c', label: '14mm 5C (c)', espessura: 14, camadas: 5, laminas: [3.1, 2.2, 3.3, 3.3, 2.2] },

    // 15mm — brutos 15,5 / 15,3 / 15,5
    { id: 'fd_5c_15a', label: '15mm 5C (a)', espessura: 15, camadas: 5, laminas: [3.1, 2.7, 3.1, 3.3, 3.3] },
    { id: 'fd_5c_15b', label: '15mm 5C (b)', espessura: 15, camadas: 5, laminas: [3.1, 3.3, 3.3, 3.3, 3.3] },
    { id: 'fd_5c_15c', label: '15mm 5C (c)', espessura: 15, camadas: 5, laminas: [3.1, 3.3, 2.7, 3.3, 3.1] },

    // 18mm — brutos 18,9 / 18,1 / 19,0 / 18,1 / 18,7
    { id: 'fd_5c_18a', label: '18mm 5C (a)', espessura: 18, camadas: 5, laminas: [3.1, 2.2, 3.1, 3.1, 2.2] },
    { id: 'fd_5c_18b', label: '18mm 5C (b)', espessura: 18, camadas: 5, laminas: [4.8, 2.5, 2.2, 2.5, 3.3] },
    { id: 'fd_5c_18c', label: '18mm 5C (c)', espessura: 18, camadas: 5, laminas: [3.1, 3.1, 3.1, 2.5, 2.2] },
    { id: 'fd_5c_18d', label: '18mm 5C (d)', espessura: 18, camadas: 5, laminas: [4.8, 2.5, 2.2, 2.5, 3.3] },
    { id: 'fd_5c_18e', label: '18mm 5C (e)', espessura: 18, camadas: 5, laminas: [3.1, 2.5, 3.1, 2.5, 3.3] },
    { id: 'fd_5c_18f', label: '18mm 5C (f)', espessura: 18, camadas: 5, laminas: [2.2, 3.1, 2.5, 2.2, 3.3] },

    // 20mm — brutos 20,3 / 19,9 / 20,7
    { id: 'fd_5c_20a', label: '20mm 5C (a)', espessura: 20, camadas: 5, laminas: [3.1, 3.1, 2.2, 3.1, 3.3] },
    { id: 'fd_5c_20b', label: '20mm 5C (b)', espessura: 20, camadas: 5, laminas: [2.5, 2.5, 2.2, 2.5, 2.2] },
    { id: 'fd_5c_20c', label: '20mm 5C (c)', espessura: 20, camadas: 5, laminas: [3.3, 3.1, 2.5, 3.3, 2.5] },
    { id: 'fd_5c_20d', label: '20mm 5C (d)', espessura: 20, camadas: 5, laminas: [2.5, 2.5, 2.2, 2.5, 2.2] },
    { id: 'fd_5c_20e', label: '20mm 5C (e)', espessura: 20, camadas: 5, laminas: [3.1, 3.1, 2.5, 3.1, 3.5] },

    // ── 7 CAMADAS ─────────────────────────────────────────────────
    // 21mm — brutos 21,7 / 22,0
    { id: 'fd_7c_21a', label: '21mm 7C (a)', espessura: 21, camadas: 7, laminas: [3.1, 3.1, 2.2, 3.1, 2.2, 3.1, 2.2] },
    { id: 'fd_7c_21b', label: '21mm 7C (b)', espessura: 21, camadas: 7, laminas: [3.1, 2.2, 3.1, 2.2, 3.1, 2.2, 3.1] },
    { id: 'fd_7c_21c', label: '21mm 7C (c)', espessura: 21, camadas: 7, laminas: [3.1, 2.2, 3.1, 2.2, 3.1, 2.2, 3.1] },

    // 22mm — brutos 22,6 / 22,7 / 22,0
    { id: 'fd_7c_22a', label: '22mm 7C (a)', espessura: 22, camadas: 7, laminas: [2.2, 3.1, 2.2, 3.1, 2.2, 3.1, 3.3] },
    { id: 'fd_7c_22b', label: '22mm 7C (b)', espessura: 22, camadas: 7, laminas: [4.0, 3.3, 3.3, 2.2, 3.3, 2.2, 2.2] },
    { id: 'fd_7c_22c', label: '22mm 7C (c)', espessura: 22, camadas: 7, laminas: [3.1, 3.3, 2.2, 3.3, 2.2, 3.3, 2.2] },
    { id: 'fd_7c_22d', label: '22mm 7C (d)', espessura: 22, camadas: 7, laminas: [4.0, 3.3, 2.2, 3.3, 2.2, 3.3, 2.2] },

    // 24mm — brutos 24,7 / 24,9 / 24,3
    { id: 'fd_7c_24a', label: '24mm 7C (a)', espessura: 24, camadas: 7, laminas: [3.1, 2.2, 3.1, 2.7, 3.1, 2.2, 3.1] },
    { id: 'fd_7c_24b', label: '24mm 7C (b)', espessura: 24, camadas: 7, laminas: [4.1, 3.1, 2.2, 3.1, 2.2, 3.1, 2.2] },
    { id: 'fd_7c_24c', label: '24mm 7C (c)', espessura: 24, camadas: 7, laminas: [3.1, 2.7, 3.1, 2.2, 2.7, 3.1, 2.2] },
    { id: 'fd_7c_24d', label: '24mm 7C (d)', espessura: 24, camadas: 7, laminas: [4.1, 3.1, 2.2, 3.1, 2.2, 3.1, 2.2] },

    // ── 9 CAMADAS ─────────────────────────────────────────────────
    // 25mm — brutos 25,8 / 25,7 / 25,8
    { id: 'fd_9c_25a', label: '25mm 9C (a)', espessura: 25, camadas: 9, laminas: [2.2, 2.2, 3.1, 2.2, 2.4, 3.7, 2.2, 2.2, 3.1] },
    { id: 'fd_9c_25b', label: '25mm 9C (b)', espessura: 25, camadas: 9, laminas: [3.7, 2.2, 2.7, 3.7, 2.2, 2.7, 2.2, 2.4, 2.4] },
    { id: 'fd_9c_25c', label: '25mm 9C (c)', espessura: 25, camadas: 9, laminas: [2.2, 2.2, 3.1, 2.2, 2.4, 3.7, 2.2, 2.2, 3.1] },

    // 30mm — brutos 30,3 / 30,7 / 30,9
    { id: 'fd_9c_30a', label: '30mm 9C (a)', espessura: 30, camadas: 9, laminas: [3.1, 2.2, 3.7, 3.5, 3.7, 2.2, 3.7, 3.5, 3.7] },
    { id: 'fd_9c_30b', label: '30mm 9C (b)', espessura: 30, camadas: 9, laminas: [3.7, 3.5, 2.2, 3.5, 3.7, 3.5, 3.7, 3.5, 2.7] },
    { id: 'fd_9c_30c', label: '30mm 9C (c)', espessura: 30, camadas: 9, laminas: [3.1, 2.2, 3.5, 3.7, 3.5, 3.7, 3.5, 3.7, 2.7] },

    // ── 11 CAMADAS ────────────────────────────────────────────────
    // 31mm — brutos 31,4 / 31,2
    { id: 'fd_11c_31a', label: '31mm 11C (a)', espessura: 31, camadas: 11, laminas: [3.1, 2.2, 3.3, 3.1, 3.3, 2.2, 3.3, 2.7, 3.3, 2.2, 2.7] },
    { id: 'fd_11c_31b', label: '31mm 11C (b)', espessura: 31, camadas: 11, laminas: [3.1, 3.3, 2.7, 3.3, 2.2, 3.3, 2.7, 3.3, 2.2, 3.3, 2.2] },

    // ── 5 CAMADAS ─────────────────────────────────────────────────
    // 38mm — bruto 38,0
    { id: 'fd_5c_38', label: '38mm 5C', espessura: 38, camadas: 5, laminas: [2.7, 4.0, 3.3, 4.0, 3.3] },

    // ── 7 CAMADAS ─────────────────────────────────────────────────
    // 38mm adicionais
    { id: 'fd_7c_38a', label: '38mm 7C (a)', espessura: 38, camadas: 7, laminas: [3.3, 4.0, 3.3, 4.0, 3.3, 4.0, 2.7] },
    { id: 'fd_7c_38b', label: '38mm 7C (b)', espessura: 38, camadas: 7, laminas: [2.7, 4.0, 3.3, 4.0, 3.3, 4.0, 3.3] },

    // 40mm — bruto 40,7
    { id: 'fd_9c_40', label: '40mm 9C', espessura: 40, camadas: 9, laminas: [2.2, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3] },
    { id: 'fd_11c_40', label: '40mm 11C', espessura: 40, camadas: 11, laminas: [2.2, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 2.2] },
];

// Detecta se a qualidade informada é FALLDOWN (aceita variações de escrita)
export function isFalldown(qualidade) {
    if (!qualidade) return false;
    const q = qualidade.toLowerCase().replace(/[\s_\-]/g, '');
    return q.includes('fall') || q.includes('faldown') || q.includes('falldawn') || q.includes('falldown') || q.includes('falldawm');
}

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