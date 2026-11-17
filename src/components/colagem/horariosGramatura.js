export const DIAS_PASSES = 7;

// Horários fixos de coleta por passada
const HORARIOS_DIA = ['07:30', '09:00', '10:00', '11:00', '13:30', '15:00', '16:00'];
const HORARIOS_NOITE = ['19:30', '21:00', '22:00', '23:00', '01:30', '03:00', '04:00'];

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
        alvo: '',
        gramatura_1: '',
        gramatura_2: '',
    };
}

export function blocosPadrao(turno) {
    return horariosTurno(turno).map((hora, i) => ({
        hora,
        itens: [itemVazio(i + 1)],
    }));
}

// Aceita folhas antigas (blocos com vários passes) e reorganiza em 7 passadas
export function normalizarBlocos(blocos, turno) {
    const horarios = horariosTurno(turno);
    const itens = (blocos || []).flatMap((bloco) => bloco?.itens || []);
    return horarios.map((hora, i) => {
        const antigo = itens[i] || {};
        return {
            hora,
            itens: [{ ...itemVazio(i + 1), ...antigo, pass: i + 1 }],
        };
    });
}