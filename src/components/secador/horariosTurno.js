// Horários dos turnos (letras A–E) usados na folha e no fechamento automático.
export const HORARIOS = {
  A: { inicio: '00:00', fim: '06:00' },
  B: { inicio: '06:00', fim: '12:00' },
  C: { inicio: '12:00', fim: '18:00' },
  D: { inicio: '18:00', fim: '00:00' },
  E: { inicio: '', fim: '' },
};

// Data e hora atuais no horário de Brasília, independente do fuso do aparelho.
export function agoraBrasilia() {
  const partes = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(new Date());
  const ler = (tipo) => Number(partes.find((p) => p.type === tipo)?.value || 0);
  return {
    ano: ler('year'),
    mes: ler('month'),
    dia: ler('day'),
    hora: ler('hour') % 24,
    minuto: ler('minute'),
    segundo: ler('second'),
  };
}

export function dataBrasiliaISO() {
  const { ano, mes, dia } = agoraBrasilia();
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

// Segundos até o fim do turno. Devolve 0 quando o horário acabou de passar
// (janela de 2 minutos, para não perder o fechamento se a aba ficar em segundo plano).
export function segundosAteFimTurno(equipe) {
  const horario = HORARIOS[equipe];
  if (!horario?.fim) return null;
  const [horaFim, minutoFim] = horario.fim.split(':').map(Number);
  const fim = (horaFim === 0 ? 24 : horaFim) * 3600 + minutoFim * 60;
  const { hora, minuto, segundo } = agoraBrasilia();
  const restante = fim - (hora * 3600 + minuto * 60 + segundo);
  if (restante <= 0) return restante >= -120 ? 0 : null;
  if (restante <= 6 * 3600) return restante;
  const desdeFim = 86400 - restante;
  return desdeFim <= 120 ? 0 : null;
}