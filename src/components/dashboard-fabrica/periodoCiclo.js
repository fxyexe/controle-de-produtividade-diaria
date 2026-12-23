import { format } from 'date-fns';

// Ciclo de fechamento: do dia 26 de um mês ao dia 26 do mês seguinte.
// Ex.: em 23/12 o período é 26/11 → 26/12.
export const calcularPeriodoCiclo = () => {
    const hoje = new Date();
    const inicio = new Date(hoje.getFullYear(), hoje.getMonth() - (hoje.getDate() >= 26 ? 0 : 1), 26);
    const fim = new Date(inicio.getFullYear(), inicio.getMonth() + 1, 26);
    return {
        inicio,
        fim,
        inicioISO: format(inicio, 'yyyy-MM-dd'),
        fimISO: format(fim, 'yyyy-MM-dd'),
        inicioLabel: format(inicio, 'dd/MM/yyyy'),
        fimLabel: format(fim, 'dd/MM/yyyy'),
    };
};