// Composição (capa / enchimento / miolo / camadas) a partir do texto do Produto
// no Controle de Cola. Ex.: "9mm 3cam" → 3,1mm / 3,1mm / 3,1mm / 3 camadas.
const COMPOSICOES = [
    { mm: 9, camadas: 3, capa: '3,1mm', enchimento: '3,1mm', miolo: '3,1mm' },
    { mm: 9, camadas: 5, capa: '2,0mm', enchimento: '1,8mm', miolo: '1,8mm' },
    { mm: 12, camadas: 5, capa: '2,2mm', enchimento: '2,2mm', miolo: '3,1mm' },
    { mm: 15, camadas: 5, capa: '3,1mm', enchimento: '3,1mm', miolo: '3,1mm' },
    { mm: 15, camadas: 7, capa: '2,2mm', enchimento: '2,2mm', miolo: '3,3mm' },
    { mm: 18, camadas: 7, capa: '2,2mm', enchimento: '2,2mm', miolo: '3,3mm' },
    { mm: 20, camadas: 7, capa: '3,1mm', enchimento: '3,1mm', miolo: '3,1mm' },
    { mm: 21, camadas: 7, capa: '3,1mm', enchimento: '3,1mm', miolo: '3,1mm' },
    { mm: 21, camadas: 9, capa: '2,2mm', enchimento: '2,2mm', miolo: '2,7mm' },
    { mm: 21, camadas: 13, capa: '1,8mm', enchimento: '1,8mm', miolo: '1,6mm' },
    { mm: 24, camadas: 7, capa: '3,1mm', enchimento: '3,1mm', miolo: '4,1mm' },
    { mm: 24, camadas: 9, capa: '2,8mm', enchimento: '2,2mm', miolo: '3,1mm' },
    { mm: 24, camadas: 11, capa: '1,5mm', enchimento: '2,7mm', miolo: '2,2mm' },
    { mm: 30, camadas: 11, capa: '1,8mm', enchimento: '3,1mm', miolo: '3,1mm' },
];

// Lê "15mm 5cam CE2+". Só preenche quando a formação CE2+ vem escrita depois
// do "Ncam" — "15mm 5cam" ou "15mm 5cam c" não trazem composição.
export function composicaoPorProduto(produto) {
    const texto = String(produto ?? '');
    const espessura = texto.match(/(\d+(?:[.,]\d+)?)\s*mm/i);
    const camadas = texto.match(/(\d+)\s*cam/i);
    if (!espessura || !camadas) return null;

    const formacao = texto.slice(camadas.index + camadas[0].length).replace(/\s+/g, '');
    if (!/ce2\+/i.test(formacao)) return null;

    const mm = parseFloat(espessura[1].replace(',', '.'));
    const numCamadas = parseInt(camadas[1], 10);
    if (!Number.isFinite(mm) || !Number.isFinite(numCamadas)) return null;

    const achada = COMPOSICOES.find((c) => c.mm === mm && c.camadas === numCamadas);
    return achada
        ? { capa: achada.capa, enchimento: achada.enchimento, miolo: achada.miolo, camadas: String(achada.camadas) }
        : null;
}