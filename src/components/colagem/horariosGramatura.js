export const PASSES_POR_HORARIO = 7;

// Horários fixos de coleta por passada
const HORARIOS_DIA = ['07:30', '09:00', '10:00', '11:00', '13:30', '15:00', '16:00'];
const HORARIOS_NOITE = ['17:30', '19:00', '20:00', '22:30', '23:30', '00:30', '01:30'];

export function horariosTurno(turno) {
    return turno === 'noite' ? HORARIOS_NOITE : HORARIOS_DIA;
}

export function itemVazio(pass) {
    return {
        pass,
        produto: '',
        pedido: '',
        cliente: '',
        bitola: '',
        alvo_min: '',
        alvo_max: '',
        gramatura_1: '',
        gramatura_2: '',
    };
}

function itensVazios() {
    return Array.from({ length: PASSES_POR_HORARIO }, (_, i) => itemVazio(i + 1));
}

export function blocosPadrao(turno) {
    return horariosTurno(turno).map((hora) => ({
        hora,
        itens: itensVazios(),
    }));
}

// Aceita folhas antigas (1 pass por horário) e reorganiza em 7 passes por horário
export function normalizarBlocos(blocos, turno) {
    const horarios = horariosTurno(turno);
    const itens = (blocos || []).flatMap((bloco) => bloco?.itens || []);
    return horarios.map((hora, i) => {
        const inicio = i * PASSES_POR_HORARIO;
        return {
            hora,
            itens: itensVazios().map((vazio, j) => {
                const antigo = itens[inicio + j] || {};
                return { ...vazio, ...antigo, pass: j + 1 };
            }),
        };
    });
}

const LINHAS_MINIMAS = 5;

const linhaEmBranco = () => ({
    cliente_pedido: '',
    capa: '',
    enchimento: '',
    miolo: '',
    camadas: '',
});

const linhaPreenchida = (linha) => ['cliente_pedido', 'capa', 'enchimento', 'miolo', 'camadas']
    .some((campo) => String(linha?.[campo] ?? '').trim());

export function composicoesVazias(quantidade = LINHAS_MINIMAS) {
    return Array.from({ length: quantidade }, linhaEmBranco);
}

// A tabela de composições cresce sozinha: sempre sobra uma linha em branco no fim,
// então ao preencher a última (5ª, 6ª, 7ª...) uma nova linha é criada.
export function ajustarLinhasComposicao(linhas) {
    let total = linhas.length;
    while (total > 1 && !linhaPreenchida(linhas[total - 1]) && !linhaPreenchida(linhas[total - 2])) {
        total -= 1;
    }
    const visiveis = linhas.slice(0, total);
    while (visiveis.length < LINHAS_MINIMAS) visiveis.push(linhaEmBranco());
    if (linhaPreenchida(visiveis[visiveis.length - 1])) visiveis.push(linhaEmBranco());
    return visiveis;
}