// Cálculos de produção por equipe — mesma lógica do resumo da folha de produtividade

export const EQUIPES_DIA = Array.from({ length: 14 }, (_, i) => String(i + 1).padStart(2, '0')).filter(eq => eq !== '13');
export const EQUIPES_NOITE = Array.from({ length: 14 }, (_, i) => String(i + 15).padStart(2, '0')).filter(eq => !['23', '24'].includes(eq));

// Meta diária de camadas (peças × camadas configuradas) — fixa em 10.000
export const META_CAMADAS_DIA = 10000;

export const HORAS_DIA = ['08:00', '09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];
export const HORAS_NOITE = ['17:00', '18:00', '19:00', '20:00', '21:00', '22:00', '23:00', '00:00', '01:00', '02:00'];

// Fim do turno do dia conforme o dia da semana:
// sexta-feira até 16:00, sábado até 12:00, demais dias até 17:00
export const getHorasDia = (dataStr) => {
    if (!dataStr) return HORAS_DIA;
    const [y, m, d] = String(dataStr).split('-').map(Number);
    if (!y || !m || !d) return HORAS_DIA;
    const diaSemana = new Date(y, m - 1, d).getDay(); // 5=sexta, 6=sábado
    if (diaSemana === 5) return HORAS_DIA.filter(h => h <= '16:00');
    if (diaSemana === 6) return HORAS_DIA.filter(h => h <= '12:00');
    return HORAS_DIA;
};

const TABELA_VALORES = {
    '800': { rt: 15.1, capa: 22.1 },
    '650': { rt: 14.1, capa: 21.1 },
    '500': { rt: 13.1, capa: 19.1 },
    '400': { rt: 12.1, capa: 18.1 },
    '300': { rt: 11.1, capa: 17.1 },
    '200': { rt: 10.1, capa: 15.1 },
    '80':  { rt: 9.1,  capa: 10.1 }
};

export const calcularHorasRetalho = (config) => (config?.periodos_retalho || []).reduce((total, p) => {
    if (!p.inicio || !p.fim) return total;
    const [hI, mI] = p.inicio.split(':').map(Number);
    const [hF, mF] = p.fim.split(':').map(Number);
    let ini = hI * 60 + mI;
    let fim = hF * 60 + mF;
    if (fim < ini) fim += 24 * 60;
    return total + (fim - ini) / 60;
}, 0);

// Peças, M³ e materiais usados pela equipe (considerando mudanças de material)
export const calcularSegmentosEquipe = (producao, config, eqNum) => {
    let materialAtual = {
        espessura: config?.espessura_mm,
        largura: config?.largura_mm,
        comprimento: config?.comprimento_mm,
        contrato: config?.contrato || '',
        qualidade: config?.qualidade || ''
    };
    let pecasSegmento = 0;
    let totalPecas = 0;
    let totalM3 = 0;
    const materiaisMap = {};

    const registrarSegmento = (pecasSeg, mat) => {
        if (pecasSeg <= 0 || !mat?.espessura || !mat?.largura || !mat?.comprimento) return;
        const m3Seg = pecasSeg * (mat.espessura / 1000) * (mat.largura / 1000) * (mat.comprimento / 1000);
        const dim = `${mat.espessura}x${mat.largura}x${mat.comprimento}`;
        if (!materiaisMap[dim]) materiaisMap[dim] = { dimensao: dim, pecas: 0, m3: 0, contrato: '', qualidade: '' };
        if (mat.contrato) materiaisMap[dim].contrato = mat.contrato;
        if (mat.qualidade) materiaisMap[dim].qualidade = mat.qualidade;
        materiaisMap[dim].pecas += pecasSeg;
        materiaisMap[dim].m3 += m3Seg;
        totalM3 += m3Seg;
    };

    (producao || []).forEach(row => {
        const qtd = row[`equipe${eqNum}`] || 0;
        totalPecas += qtd;
        if (row.mudancasEquipes && row.mudancasEquipes[eqNum]) {
            registrarSegmento(pecasSegmento, materialAtual);
            const mudanca = row.mudancasEquipes[eqNum];
            materialAtual = {
                espessura: mudanca.espessura,
                largura: parseInt(mudanca.dimensao?.split('x')[1]) || 0,
                comprimento: parseInt(mudanca.dimensao?.split('x')[2]) || 0,
                contrato: mudanca.contrato || '',
                qualidade: mudanca.qualidade || ''
            };
            pecasSegmento = qtd;
        } else {
            pecasSegmento += qtd;
        }
    });
    registrarSegmento(pecasSegmento, materialAtual);

    return { pecas: totalPecas, m3: totalM3, materiais: Object.values(materiaisMap) };
};

// Capa e RT a partir do M³ da equipe
export const calcularCapaRT = (m3Equipe, config) => {
    const horasRT = calcularHorasRetalho(config);
    const horasCapa = 9 - horasRT;

    const resultados = {};
    Object.keys(TABELA_VALORES).forEach(col => {
        const v = TABELA_VALORES[col];
        resultados[col] = { resultado: ((horasRT * v.rt) + (horasCapa * v.capa)) / 9, valores: v };
    });

    let colMaisProxima = '800';
    let menorDiff = Infinity;
    Object.keys(resultados).forEach(col => {
        const diff = Math.abs(m3Equipe - resultados[col].resultado);
        if (diff < menorDiff) { menorDiff = diff; colMaisProxima = col; }
    });

    const res = resultados[colMaisProxima];
    const capa = m3Equipe - res.resultado + res.valores.capa;
    return { capa, rt: capa - 7 };
};

// Métricas completas de uma folha, agrupadas por número de equipe
export const calcularMetricasFolha = (folha) => {
    const out = {};
    const mesclado = folha?.totalM3Mesclado;

    (folha?.equipes || []).forEach(config => {
        const eqNum = config.numero;
        if (!eqNum) return;

        const seg = calcularSegmentosEquipe(folha.producao, config, eqNum);

        let m3 = seg.m3;
        let capa = 0;
        let rt = 0;

        if (mesclado?.capaPorEquipe && mesclado?.rtPorEquipe) {
            m3 = mesclado.porEquipe?.[eqNum] || 0;
            capa = mesclado.capaPorEquipe[eqNum] || 0;
            rt = mesclado.rtPorEquipe[eqNum] || 0;
        } else if (m3 > 0) {
            const cr = calcularCapaRT(m3, config);
            capa = cr.capa;
            rt = cr.rt;
        }

        out[eqNum] = { pecas: seg.pecas, m3, capa, rt, materiais: seg.materiais };
    });

    return out;
};