// Modelo do relatório, independente da tela, de inputs e de largura de viewport.
const CERTS = ['cert_ce4', 'cert_ce2', 'cert_fsc', 'cert_ukca', 'cert_ps122'];
export const CAMPOS_ACABAMENTO = { esquadrejadeira: 'registros_esquadrejadeira', lixadeira: 'registros_lixadeira_v2', produto_acabado: 'registros_produto_acabado', formao: 'registros_formao_v2', prensa: 'registros_prensa_v2' };
const DOCS = {
  esquadrejadeira: ['RELATÓRIO ESQUADREJADEIRA', 'RQ-10', '06', '05', '18/04/2024'],
  lixadeira: ['RELATÓRIO LIXADEIRA', 'RQ-11', '09', '08', '27/06/2025'],
  produto_acabado: ['RELATÓRIO DE PRODUTO ACABADO', 'RQ-12', '14', '13', '04/05/2026'],
  formao: ['RELATÓRIO DE FORMÃO', 'RQ-09', '04', '03', '19/08/2024'],
  prensa: ['RELATÓRIO PRENSA', 'RQ-08', '07', '06', '08/07/2024'],
};
export function documentoAcabamento(folha) {
  const [titulo, codigo, nova, antiga, dataAntiga] = DOCS[folha.tipo];
  const novo = folha.data >= '2026-09-24';
  return { titulo: !novo && folha.tipo === 'prensa' ? 'RELATÓRIO PRENSAS' : titulo, codigo, revisao: novo ? nova : antiga, dataDoc: novo ? '24/09/2026' : dataAntiga };
}
const cell = (value, rowSpan = 1, colSpan = 1, fill = null) => ({ text: value == null ? '' : String(value), rowSpan, colSpan, fill });
const mark = value => value === true ? 'X' : value === false || value == null ? '' : String(value);
const flat = (labels, weights, rows, fields, titulo = '') => ({ titulo, weights, head: [labels], groups: rows.map(row => [fields.map(field => typeof field === 'function' ? field(row) : row[field] ?? '')]) });
const horas = turno => turno === 'noite' ? ['17:30', '19:30', '20:30', '22:30', '23:30', '00:30', '01:30'] : ['07:30', '09:30', '11:30', '13:30', '14:30', '15:30', '16:30'];
const subHoras = turno => turno === 'noite' ? ['17:40', '19:40', '20:40', '22:40', '23:40', '00:40', '01:40'] : ['07:40', '09:40', '11:40', '13:40', '14:40', '15:40', '16:40'];
function blocosVazios(turno, lixadeira = false) {
  const subs = lixadeira && turno === 'noite' ? ['17:40', '19:35', '20:35', '21:35', '23:35', '00:35', '01:35'] : subHoras(turno);
  const principais = lixadeira && turno === 'noite' ? ['17:30', '19:30', '20:30', '21:30', '23:30', '00:30', '01:30'] : horas(turno);
  return principais.map((hora, i) => ({ hora, horaSub: subs[i], sublinhas: ['Lix.1', 'Lix.2( )', 'CAL.( )'].map(maquina => ({ maquina, chapas: Array.from({ length: lixadeira ? 3 : 2 }, (_, c) => ({ ch: `${lixadeira ? 'CH' : 'F'}${c + 1}` })) })) }));
}
function tabelaProduto(registros, turno) {
  const weights = [1.2, 1.5, 4.5, 2.6, 1.3, 1.3, 3.1, 1, 1, .85, .85, .85, .85, 1, 1, 1];
  const head = [
    [cell('Horas', 2), cell('Máq.', 2), cell('Produto', 2), cell('Pedido', 2), cell('Altura dos Fardos', 1, 2, 'yellow'), cell('Cliente', 2), cell('Legalidade Carimbo', 1, 2, 'yellow'), cell('Tipo Certificação', 1, 5, 'green'), cell('Pintura nas Caixas', 1, 2, 'blue')],
    [cell('Fardo 1', 1, 1, 'yellow'), cell('Fardo 2', 1, 1, 'yellow'), cell('Boa', 1, 1, 'yellow'), cell('Ruim', 1, 1, 'yellow'), ...['CE4', 'CE2+', 'FSC', 'UKCA', 'PS1-22'].map(v => cell(v, 1, 1, 'green')), cell('Boa', 1, 1, 'blue'), cell('Ruim', 1, 1, 'blue')],
  ];
  if (registros.length && !registros[0].sublinhas) {
    return { weights, head, groups: registros.map(r => [[r.hora, r.maquina, r.produto, r.pedido, r.altura_fardos ?? r.fardo1, r.altura_fardos2 ?? r.fardo2, r.cliente, mark(r.carimbo_boa), mark(r.carimbo_ruim), ...CERTS.map(f => mark(r[f])), mark(r.pintura_boa), mark(r.pintura_ruim)]]) };
  }
  const blocos = registros.length ? registros : blocosVazios(turno);
  const groups = blocos.map(b => {
    const subs = (b.sublinhas || []).map(s => ({ ...s, chapas: s.chapas?.length ? s.chapas : [{ ch: 'F1' }, { ch: 'F2' }] }));
    const total = subs.reduce((n, s) => n + s.chapas.length, 0);
    return subs.flatMap((s, si) => s.chapas.map((ch, ci) => {
      const row = [];
      if (!ci && si === 0) row.push(cell(b.hora, s.chapas.length));
      if (!ci && si === 1) row.push(cell(b.horaSub, total - subs[0].chapas.length));
      if (!ci) row.push(cell(s.maquina, s.chapas.length), cell(s.produto ?? b.produto, s.chapas.length), cell(s.pedido ?? b.pedido, s.chapas.length));
      row.push(cell(ch.fardo1 ?? (ci === 0 ? s.fardo1 : '') ?? '', 1, 1, 'yellow'), cell(ch.fardo2 ?? (ci === 0 ? s.fardo2 : '') ?? '', 1, 1, 'yellow'));
      if (!ci) row.push(cell(s.cliente ?? b.cliente, s.chapas.length));
      row.push(...['carimbo_boa', 'carimbo_ruim', ...CERTS, 'pintura_boa', 'pintura_ruim'].map((f, i) => cell(mark(ch[f] ?? s[f] ?? b[f]), 1, 1, i < 2 ? 'yellow' : i < 7 ? 'green' : 'blue')));
      return row;
    }));
  });
  return { weights, head, groups };
}
function tabelaLixadeira(registros, turno) {
  if (registros.length && !registros[0].sublinhas) return flat(['Horas', 'Máquina', 'Produto', 'Pedido', 'Esp. 1', 'Esp. 2', 'Esp. 3', 'Esp. 4', 'Esp. 5', 'Umidade %'], [1.2, 1.5, 4, 2.5, 1, 1, 1, 1, 1, 1.4], registros, ['hora', 'maquina', 'produto', 'pedido', 'esp1', 'esp2', 'esp3', 'esp4', 'esp5', 'umidade']);
  const blocos = registros.length ? registros : blocosVazios(turno, true);
  const extras = blocos.some(b => b.sublinhas?.some(s => s.chapas?.some(c => [c.esp5, c.esp6].some(v => v != null && v !== ''))));
  const medidas = extras ? ['esp1', 'esp2', 'esp3', 'esp4', 'esp5', 'esp6'] : ['esp1', 'esp2', 'esp3', 'esp4'];
  const head = [[cell('Horas', 2), cell('Máquina', 2), cell('CH', 2), cell('Produto', 2), cell('Pedido', 2), cell('Espessuras (mm)', 1, medidas.length, 'blue'), cell('Umidade %', 1, 2)], [...medidas.map((_, i) => cell(`Esp. ${i + 1}`, 1, 1, 'blue')), 'Umid. 1', 'Umid. 2']];
  const groups = blocos.map(b => {
    const subs = (b.sublinhas || []).map(s => ({ ...s, chapas: s.chapas?.length ? s.chapas : [{ ch: 'CH1' }, { ch: 'CH2' }, { ch: 'CH3' }] }));
    const total = subs.reduce((n, s) => n + s.chapas.length, 0);
    return subs.flatMap((s, si) => s.chapas.map((c, ci) => {
      const row = [];
      if (!ci && si === 0) row.push(cell(b.hora, s.chapas.length));
      if (!ci && si === 1) row.push(cell(b.horaSub, total - subs[0].chapas.length));
      if (!ci) row.push(cell(s.maquina, s.chapas.length));
      row.push(c.ch);
      if (!ci) row.push(cell(s.produto ?? b.produto, s.chapas.length), cell(s.pedido ?? b.pedido, s.chapas.length));
      row.push(...medidas.map(f => cell(c[f], 1, 1, 'blue')), c.umidade ?? '', c.umidade2 ?? '');
      return row;
    }));
  });
  return { head, weights: [1.2, 1.6, .9, 4, 2.5, ...medidas.map(() => 1.1), 1.2, 1.2], groups };
}
export function tabelaRegistrosAcabamento(folha) {
  const regs = folha[CAMPOS_ACABAMENTO[folha.tipo]] || [];
  if (folha.tipo === 'produto_acabado') return tabelaProduto(regs, folha.turno);
  if (folha.tipo === 'lixadeira') return tabelaLixadeira(regs, folha.turno);
  if (folha.tipo === 'esquadrejadeira') {
    const rows = regs.length ? regs : horas(folha.turno).flatMap((hora, i) => [{ serra: 1, hora }, { serra: 2, hora: subHoras(folha.turno)[i] }]);
    return flat(['Serra', 'Horas', 'Produto', 'Pedido', 'Comp.', 'Larg.', 'Esquadro'], [1, 1.4, 3.8, 2.3, 1.5, 1.5, 1.5], rows, ['serra', 'hora', 'produto', 'pedido', 'comp', 'larg', 'esquadro']);
  }
  if (folha.tipo === 'formao') {
    const media = r => { const vals = [r.fibra1, r.fibra2, r.fibra3].map(v => parseFloat(String(v ?? '').replace(',', '.'))).filter(v => !Number.isNaN(v)); return vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2) : r.media ?? ''; };
    return flat(['Horas', 'Produto', 'Pedido', 'Nº Prensa', 'Esp. Mín.', 'Esp. Máx.', 'Fibra 1 (%)', 'Fibra 2 (%)', 'Fibra 3 (%)', 'Média (%)'], [1.2, 3.5, 2.2, 1.3, 1.3, 1.3, 1.4, 1.4, 1.4, 1.4], regs.length ? regs : Array.from({ length: 100 }, () => ({})), ['hora', 'produto', 'pedido', 'n_prensa', 'esp_min', 'esp_max', 'fibra1', 'fibra2', 'fibra3', media]);
  }
  const horarios = folha.turno === 'noite' ? ['18:00', '20:30', '22:30', '00:30'] : ['07:30', '10:00', '13:30', '15:30'];
  const rows = regs.length ? regs : horarios.flatMap(hora => Array.from({ length: 9 }, (_, i) => ({ hora, n_prensa: String(i + 1).padStart(2, '0') })));
  const extra = rows.some(r => r.temp_pratos != null && r.temp_pratos !== '');
  const labels = ['Horas', 'Nº Prensa', 'Produto', 'Pedido', 'Temp. Prensa (°C)', ...(extra ? ['Temp. Pratos (°C)'] : []), 'Medida 1', 'Medida 2', 'Medida 3', 'Medida 4', 'Medida 5', 'Medida 6', 'Aperto', 'Tempo Permanência (Min)'];
  const fields = ['hora', 'n_prensa', 'produto', 'pedido', 'temp_prensa', ...(extra ? ['temp_pratos'] : []), 'medida1', 'medida2', 'medida3', 'medida4', 'medida5', 'medida6', 'aperto', 'tempo_permanencia'];
  const table = flat(labels, [1.2, 1.1, 3.8, 2.2, 1.4, ...(extra ? [1.4] : []), 1, 1, 1, 1, 1, 1, 1, 1.7], rows, fields);
  table.groups = [];
  rows.forEach((r, i) => {
    const hora = r.hora ?? horarios[Math.floor(i / 9)] ?? '';
    if (!i || hora !== (rows[i - 1].hora ?? horarios[Math.floor((i - 1) / 9)])) table.groups.push([]);
    table.groups[table.groups.length - 1].push(fields.map(f => f === 'hora' ? hora : f === 'n_prensa' ? r[f] ?? String(i % 9 + 1).padStart(2, '0') : r[f] ?? ''));
  });
  return table;
}
export function tabelasEspecificacoesAcabamento(folha) {
  const specs = (title, labels, rows) => ({ titulo: title, head: [labels], weights: labels.map(() => 1), groups: rows.map(r => [r]) });
  if (folha.tipo === 'esquadrejadeira') return [specs('Tolerância Dimensões', ['Dimensões', 'Comprimento', 'Largura', 'Esquadro'], [['2500 X 1250mm', '2498 a 2500mm', '1248 a 1250mm', '0,0 a 0,2mm'], ['2440 X 1220mm', '2438 a 2440mm', '1218 a 1220mm', '0,0 a 0,2mm']])];
  const ps = [['12mm', '15/32', '11,2', '12,7'], ['15mm', '19/32', '14,3', '15,9'], ['18mm', '23/32', '17,5', '19,0']];
  if (folha.tipo === 'lixadeira') return [
    specs('Especificações espessura PS1-22', ['mm', 'Pol.', 'Mín.', 'Máx.'], ps),
    specs('Especificações espessura CE4', ['Tolerância'], [['± 0,7mm']]),
    specs('Espessura do painel (EN 315) CE2+', ['Espessura', 'Mín.', 'Máx.'], [[9, '8,33', '9,47'], [12, '11,24', '12,56'], [15, '14,15', '15,65'], [18, '17,06', '18,74'], [20, '19', '20,8'], [21, '19,97', '21,83'], [22, '20,94', '22,86'], [24, '22,88', '24,92'], [27, '25,25', '27,81'], [30, '28,1', '30,9']]),
  ];
  if (folha.tipo === 'produto_acabado' && folha.data < '2026-09-24') return [
    specs('ESPESSURAS CE2+', ['Espessura', 'Mín.', 'Máx.'], [['9mm', '83,3', '94,7'], ['12mm', '84,3', '94,2'], ['15mm', '84,9', '93,9'], ['18mm', '85,3', '93,7'], ['20mm', '85,5', '93,6'], ['21mm', '85,5', '93,9'], ['22mm', '85,8', '91,4'], ['24mm', '86,9', '94,7'], ['27mm', '90,9', '91,8'], ['30mm', '84,3', '92,7']]),
    specs('ESPESSURAS PS1-22', ['mm', 'Pol.', 'Mín.', 'Máx.'], ps),
    specs('ALTURA DOS FARDOS, CE4: 87cm a 90cm', ['Espessura', 'Mín.', 'Máx.'], [['12mm', '86,0', '95,0'], ['15mm', '86,0', '95,0'], ['18mm', '87,5', '95,0']]),
  ];
  return [];
}