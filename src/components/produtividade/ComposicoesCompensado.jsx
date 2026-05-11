// Composições de compensado para EXPORTAÇÃO
// Cada composição tem: id, espessura final, camadas, e lista de lâminas em mm
export const COMPOSICOES_EXPORTACAO = [
    // 3 Camadas
    { id: 'exp_3c_06', label: '06mm 3C', espessura: 6, camadas: 3, laminas: [2.20, 1.80, 2.20] },
    { id: 'exp_3c_09', label: '09mm 3C', espessura: 9, camadas: 3, laminas: [3.10, 3.10, 3.10] },

    // 5 Camadas
    { id: 'exp_5c_09', label: '09mm 5C', espessura: 9, camadas: 5, laminas: [1.80, 1.80, 1.80, 1.80, 1.80] },
    { id: 'exp_5c_12a', label: '12mm 5C', espessura: 12, camadas: 5, laminas: [2.2, 3.1, 3.1, 3.1, 3.1] },
    { id: 'exp_5c_14', label: '14mm 5C', espessura: 14, camadas: 5, laminas: [3.1, 3.1, 3.5, 3.1, 3.8] },
    { id: 'exp_5c_15a', label: '15mm 5C (a)', espessura: 15, camadas: 5, laminas: [3.1, 3.1, 3.1, 3.1, 3.1] },
    { id: 'exp_5c_15b', label: '15mm 5C (b)', espessura: 15, camadas: 5, laminas: [2.2, 3.1, 3.8, 3.1, 3.1] },
    { id: 'exp_5c_18a', label: '18mm 5C (a)', espessura: 18, camadas: 5, laminas: [3.1, 3.1, 3.5, 3.1, 4.8] },
    { id: 'exp_5c_18b', label: '18mm 5C (b)', espessura: 18, camadas: 5, laminas: [3.1, 3.1, 3.1, 3.1, 3.1] },

    // 7 Camadas
    { id: 'exp_7c_18a', label: '18mm 7C (a)', espessura: 18, camadas: 7, laminas: [2.2, 2.2, 3.3, 3.1, 3.3, 2.2, 2.2] },
    { id: 'exp_7c_18b', label: '18mm 7C (b)', espessura: 18, camadas: 7, laminas: [2.2, 3.1, 3.3, 3.1, 3.3, 3.1, 2.2] },
    { id: 'exp_7c_20a', label: '20mm 7C (a)', espessura: 20, camadas: 7, laminas: [2.2, 2.2, 3.3, 3.3, 3.3, 3.1, 3.1] },
    { id: 'exp_7c_20b', label: '20mm 7C (b)', espessura: 20, camadas: 7, laminas: [2.2, 2.2, 3.3, 3.1, 3.3, 2.2, 3.1] },
    { id: 'exp_7c_21', label: '21mm 7C', espessura: 21, camadas: 7, laminas: [2.2, 3.1, 3.3, 3.1, 3.3, 3.1, 3.3] },
    { id: 'exp_7c_24a', label: '24mm 7C (a)', espessura: 24, camadas: 7, laminas: [3.1, 3.1, 3.1, 3.3, 3.1, 3.3, 4.0] },
    { id: 'exp_7c_24b', label: '24mm 7C (b)', espessura: 24, camadas: 7, laminas: [3.1, 3.1, 3.3, 3.1, 3.3, 3.1, 4.0] },

    // 9 Camadas
    { id: 'exp_9c_18a', label: '18mm 9C (a)', espessura: 18, camadas: 9, laminas: [2.2, 2.2, 2.2, 2.2, 2.2, 2.5, 2.2, 2.2, 2.2] },
    { id: 'exp_9c_18b', label: '18mm 9C (b)', espessura: 18, camadas: 9, laminas: [2.2, 1.8, 2.2, 2.2, 2.2, 2.5, 3.1, 2.2, 2.2] },
    { id: 'exp_9c_20', label: '20mm 9C', espessura: 20, camadas: 9, laminas: [2.2, 2.2, 2.2, 2.2, 2.5, 2.2, 2.2, 2.5, 2.2] },
    { id: 'exp_9c_22a', label: '22mm 9C (a)', espessura: 22, camadas: 9, laminas: [2.2, 2.2, 2.5, 2.2, 2.5, 2.2, 3.1, 2.2, 2.5] },
    { id: 'exp_9c_22b', label: '22mm 9C (b)', espessura: 22, camadas: 9, laminas: [2.2, 2.2, 2.5, 2.5, 2.2, 2.5, 3.1, 2.2, 2.5] },
    { id: 'exp_9c_24a', label: '24mm 9C (a)', espessura: 24, camadas: 9, laminas: [2.2, 2.2, 3.5, 3.1, 2.2, 4.0, 2.2, 3.5, 3.1] },
    { id: 'exp_9c_24b', label: '24mm 9C (b)', espessura: 24, camadas: 9, laminas: [2.2, 2.2, 3.1, 3.5, 2.2, 4.0, 3.5, 3.1, 2.2] },
    { id: 'exp_9c_30', label: '30mm 9C', espessura: 30, camadas: 9, laminas: [3.1, 3.1, 3.5, 3.1, 4.0, 3.5, 3.1, 3.1, 3.5] },

    // 11 Camadas
    { id: 'exp_11c_30', label: '30mm 11C', espessura: 30, camadas: 11, laminas: [3.5, 2.2, 3.5, 2.2, 3.5, 2.2, 3.5, 2.2, 3.5, 2.2, 3.5] },

    // 13 Camadas
    { id: 'exp_13c_40', label: '40mm 13C', espessura: 40, camadas: 13, laminas: [3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3] },
    { id: 'exp_13c_41', label: '41mm 13C', espessura: 41, camadas: 13, laminas: [3.1, 3.1, 3.1, 3.1, 3.1, 3.3, 3.1, 3.3, 3.1, 3.3, 3.1, 3.3, 3.1] },
];

// Composições de FALLDOWN (Mercado Interno) - será preenchido depois
export const COMPOSICOES_FALLDOWN = [];

// Cores para CAPA (verde), M.COLA (azul), M.SECO (vermelho)
export const TIPOS_LAMINA = {
    CAPA: { label: 'CAPA', bg: 'bg-green-500', text: 'text-white' },
    M_COLA: { label: 'M.COLA', bg: 'bg-blue-500', text: 'text-white' },
    M_SECO: { label: 'M.SECO', bg: 'bg-red-500', text: 'text-white' },
};

// Para cada composição, inferir tipo de cada lâmina (simplificado):
// - Primeira e última = CAPA
// - Lâminas em posições pares (0-indexed) depois da capa = M.SECO
// - Lâminas em posições ímpares = M.COLA
export function getTipoLamina(index, totalCamadas) {
    if (index === 0 || index === totalCamadas - 1) return 'CAPA';
    if (index % 2 === 0) return 'M_SECO';
    return 'M_COLA';
}