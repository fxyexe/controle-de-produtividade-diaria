export const DIAS_PASSES = 7;

function faixa(inicio) {
    const fim = (inicio + 1) % 24;
    return `${String(inicio).padStart(2, '0')}:00-${String(fim).padStart(2, '0')}:00`;
}

export function itensVazios() {
    return Array.from({ length: DIAS_PASSES }, (_, i) => ({
        pass: i + 1,
        produto: '',
        pedido: '',
        cliente: '',
        bitola: '',
        alvo: '',
        gramatura_1: '',
        gramatura_2: '',
    }));
}

export function blocosPadrao(turno) {
    const inicio = turno === 'noite' ? 18 : 7;
    const quantidade = turno === 'noite' ? 12 : 10;
    return Array.from({ length: quantidade }, (_, i) => ({
        hora: faixa((inicio + i) % 24),
        itens: itensVazios(),
    }));
}