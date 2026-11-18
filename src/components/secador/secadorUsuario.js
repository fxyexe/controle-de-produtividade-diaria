// Deriva o secador a partir do nome de usuário.
// Ex: OMECO02 / OMECO 02 / omeco2 → 'OMECO 02'; INDUMEC → 'INDUMEC'; FEZER → 'FEZER'.
export const SECADORES = ['INDUMEC', 'OMECO 01', 'OMECO 02', 'FEZER'];

export function secadorPorUsuario(usuario) {
  const chave = String(usuario || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!chave) return '';
  if (chave.startsWith('INDUMEC')) return 'INDUMEC';
  if (chave.startsWith('FEZER')) return 'FEZER';
  const m = chave.match(/^OMECO0*(\d{1,2})$/);
  if (m) {
    const n = Number(m[1]);
    if (n === 1) return 'OMECO 01';
    if (n === 2) return 'OMECO 02';
  }
  return '';
}