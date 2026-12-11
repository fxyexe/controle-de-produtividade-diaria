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

export function composicoesVazias() {
    return Array.from({ length: 5 }, () => ({
        cliente_pedido: '',
        capa: '',
        enchimento: '',
        miolo: '',
        camadas: '',
    }));
}