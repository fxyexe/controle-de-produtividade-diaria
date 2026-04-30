import React from 'react';

const BLOCOS_DIA = [
  { hora: '07:30', horaSub: '07:40' },
  { hora: '09:30', horaSub: '09:40' },
  { hora: '11:30', horaSub: '11:40' },
  { hora: '13:30', horaSub: '13:40' },
  { hora: '14:30', horaSub: '14:40' },
  { hora: '15:30', horaSub: '15:40' },
  { hora: '16:30', horaSub: '16:40' },
];
const BLOCOS_NOITE = [
  { hora: '17:30', horaSub: '17:40' },
  { hora: '19:30', horaSub: '19:40' },
  { hora: '20:30', horaSub: '20:40' },
  { hora: '22:30', horaSub: '22:40' },
  { hora: '23:30', horaSub: '23:40' },
  { hora: '00:30', horaSub: '00:40' },
  { hora: '01:30', horaSub: '01:40' },
];

// Cada máquina tem 3 chapas (CH1, CH2, CH3)
const MAQUINAS = ['Lix.1', 'Lix.2( )', 'CAL.( )'];
const CH_LABELS = ['CH1', 'CH2', 'CH3'];

function initSublinha(maquina) {
  return {
    maquina,
    produto: '', pedido: '', cliente: '',
    fardo1: '', fardo2: '',
    carimbo_boa: false, carimbo_ruim: false, pintura_boa: false, pintura_ruim: false,
    cert_ce4: false, cert_1pac: false, cert_1mkca: false, cert_lmkca: false, cert_ps122: false,
    chapas: [
      { ch: 'CH1' },
      { ch: 'CH2' },
      { ch: 'CH3' },
    ],
  };
}

function initBlocos(turno) {
  const lista = turno === 'noite' ? BLOCOS_NOITE : BLOCOS_DIA;
  return lista.map(({ hora, horaSub }) => ({
    hora, horaSub,
    produto: '', pedido: '', cliente: '',
    carimbo_boa: '', carimbo_ruim: '', pintura_boa: '', pintura_ruim: '',
    sublinhas: MAQUINAS.map(initSublinha),
  }));
}

function isFormatoNovo(registros) {
  return registros && registros.length > 0 && registros[0].sublinhas !== undefined;
}

const CE2_TOLERANCIAS = [
  ['9mm','83,3','94,7'],['12mm','84,3','94,2'],['15mm','84,9','93,9'],['18mm','85,3','93,7'],
  ['20mm','85,5','93,6'],['21mm','85,5','93,9'],['22mm','85,8','91,4'],['24mm','86,9','94,7'],
  ['27mm','90,9','91,8'],['30mm','84,3','92,7'],
];
const PS122 = [['12mm','15/32','11,2','12,7'],['15mm','19/32','14,3','15,9'],['18mm','23/32','17,5','19,0']];
const ALTURA_FARDOS = [['12mm','86,0','95,0'],['15mm','86,0','95,0'],['18mm','87,5','95,0']];

const CERTS = [
  { field: 'cert_ce4', label: 'CE4' },
  { field: 'cert_1pac', label: '1PAC' },
  { field: 'cert_1mkca', label: '1MKCA' },
  { field: 'cert_lmkca', label: 'LMKCA' },
  { field: 'cert_ps122', label: 'PS1-22' },
];

export default function FolhaProdutoAcabado({ registros = [], onChange, readOnly = false, turno = 'dia', celulasEditadas = [], onCelulaEditada }) {
  const formatoNovo = isFormatoNovo(registros);
  const blocos = formatoNovo
    ? registros
    : (registros && registros.length > 0)
      ? null
      : initBlocos(turno);

  const updateBloco = (bIdx, field, val) => {
    const updated = blocos.map((b, i) => i === bIdx ? { ...b, [field]: val } : b);
    onChange(updated);
    if (onCelulaEditada) onCelulaEditada(`${bIdx}:${field}`);
  };

  const updateSub = (bIdx, sIdx, field, val) => {
    const updated = blocos.map((b, i) => {
      if (i !== bIdx) return b;
      const novasSubs = b.sublinhas.map((s, j) => j === sIdx ? { ...s, [field]: val } : s);
      return { ...b, sublinhas: novasSubs };
    });
    onChange(updated);
    if (onCelulaEditada) onCelulaEditada(`${bIdx}:${sIdx}:${field}`);
  };

  const updateChapa = (bIdx, sIdx, cIdx, field, val) => {
    const updated = blocos.map((b, i) => {
      if (i !== bIdx) return b;
      const novasSubs = b.sublinhas.map((s, j) => {
        if (j !== sIdx) return s;
        const novasChapas = (s.chapas || []).map((c, k) => k === cIdx ? { ...c, [field]: val } : c);
        return { ...s, chapas: novasChapas };
      });
      return { ...b, sublinhas: novasSubs };
    });
    onChange(updated);
    if (onCelulaEditada) onCelulaEditada(`${bIdx}:${sIdx}:${cIdx}:${field}`);
  };

  const toggleSub = (bIdx, sIdx, field) => {
    if (readOnly) return;
    const sub = blocos[bIdx]?.sublinhas[sIdx];
    updateSub(bIdx, sIdx, field, !sub?.[field]);
  };

  const inp = (val, onCh, editada = false) => (
    <input value={val ?? ''} onChange={e => !readOnly && onCh(e.target.value)} readOnly={readOnly}
      className={`w-full h-6 text-[11px] border-0 rounded-none text-center p-0 focus:outline-none focus:ring-1 focus:ring-blue-400 ${editada ? 'bg-yellow-200' : 'bg-transparent'}`} />
  );
  const inpGrow = (val, onCh, editada = false) => (
    <div style={{ position: 'relative', display: 'inline-block', minWidth: 72, width: '100%' }}>
      <span style={{
        visibility: 'hidden', whiteSpace: 'pre', fontSize: 11, padding: '0 4px',
        position: 'absolute', pointerEvents: 'none', fontFamily: 'inherit',
      }}>{(val || '') + 'M'}</span>
      <input
        value={val ?? ''}
        onChange={e => !readOnly && onCh(e.target.value)}
        readOnly={readOnly}
        className={`h-full text-[11px] border-0 rounded-none text-center p-1 focus:outline-none focus:ring-1 focus:ring-blue-400 ${editada ? 'bg-yellow-200' : 'bg-transparent'}`}
        style={{ width: '100%', minWidth: 72, display: 'block' }}
      />
    </div>
  );

  const ExemploCarimbos = () => (
    <div className="flex flex-col gap-2 text-[10px]">
      <div className="font-bold text-[11px] text-slate-700 mb-1">Exemplos carimbos CE2+ / FSC / UKCA / PS1-22</div>

      {/* Linha 1: CE2+ 18mm + FSC lado a lado */}
      <div className="flex gap-2">
        <div className="border-2 border-slate-600 p-1.5 w-44 bg-white">
          <div className="text-[9px] text-slate-500 mb-0.5">1034</div>
          <div className="flex gap-2 items-start">
            <div className="text-2xl font-bold leading-none">CE</div>
            <div className="flex flex-col text-[9px] leading-tight mt-0.5">
              <span>BRASNILE INDUSTRIAL LTDA.</span>
              <span>TRÊS BARRAS · SANTA CATARINA, BRAZIL</span>
              <span>ROD. SC-303 · KM-05</span>
              <span>DOP-BR-2019-01-CE2+</span>
            </div>
          </div>
          <div className="mt-1 text-[9px] leading-tight">
            <div className="font-bold">19</div>
            <div>EN 13986:2004 +A1:2015</div>
            <div>EN 636-2 S</div>
            <div>E1</div>
            <div>18mm</div>
            <div className="mt-0.5 font-semibold">Bond Class 3<br/>Structural</div>
          </div>
        </div>

        {/* FSC ao lado do CE */}
        <div className="border-2 border-slate-600 p-1.5 w-36 bg-white flex gap-2 items-start">
          <div className="flex flex-col items-center text-center">
            <div className="text-xl font-bold">FSC</div>
            <div className="text-[8px]">www.fsc.org</div>
            <div className="text-[8px] font-semibold mt-0.5">100%<br/>Wood from well-<br/>managed forests</div>
          </div>
          <div className="text-[9px] font-semibold mt-1">FSC® C148654</div>
        </div>

        {/* Carimbo IBCI / PS1-22 */}
        <div className="border-2 border-black p-0 w-36 bg-white text-center font-bold text-black overflow-hidden" style={{fontFamily: 'Arial, sans-serif'}}>
          {/* Topo: AUDITED BY IBCI */}
          <div className="border-b-2 border-black px-1 py-0.5">
            <div className="text-[8px] font-bold tracking-wide">AUDITED BY</div>
            <div className="text-[22px] font-black leading-none tracking-tight">IBCI</div>
          </div>
          {/* Meio: especificações */}
          <div className="border-b-2 border-black px-1 py-1">
            <div className="text-[8px] font-bold leading-tight">RATED SHEATHING</div>
            <div className="text-[8px] font-bold leading-tight">C-D</div>
            <div className="text-[8px] font-bold leading-tight">32/16</div>
            <div className="text-[8px] font-bold leading-tight">SIZED FOR SPACING</div>
            <div className="text-[8px] font-bold leading-tight">EXPOSURE 1</div>
            <div className="text-[8px] font-bold leading-tight">THICKNESS 0.453 IN.</div>
          </div>
          {/* PS1-22 */}
          <div className="border-b-2 border-black px-1 py-0.5">
            <div className="text-[8px] font-bold leading-tight">PS1-22</div>
            <div className="text-[8px] font-bold leading-tight">15/32 CATEGORY</div>
          </div>
          {/* BRASNILE */}
          <div className="px-1 py-0.5">
            <div className="text-[8px] font-bold leading-tight">BRASNILE</div>
            <div className="text-[8px] font-bold leading-tight">MILL IBCI - 008</div>
          </div>
        </div>
      </div>

      {/* Linha 2: CE2+ + UKCA 12mm */}
      <div className="border-2 border-slate-600 p-1.5 w-44 bg-white">
        <div className="text-[9px] text-slate-500 mb-0.5">1034</div>
        <div className="flex gap-2 items-start">
          <div className="flex flex-col items-center gap-0.5">
            <div className="text-2xl font-bold leading-none">CE</div>
            <div className="border border-slate-600 text-[8px] font-bold px-1 py-0.5 leading-tight text-center">
              <div>UK</div>
              <div className="text-[7px]">CA</div>
            </div>
          </div>
          <div className="flex flex-col text-[9px] leading-tight mt-0.5">
            <span>BRASNILE INDUSTRIAL LTDA.</span>
            <span>TRÊS BARRAS · SANTA CATARINA, BRAZIL</span>
            <span>ROD. SC-303 · KM-05 · NDE</span>
            <span>DOP-BR-2019-01-CE2+</span>
          </div>
        </div>
        <div className="mt-1 text-[9px] leading-tight">
          <div className="font-bold">1G</div>
          <div>EN 13986:2004 +A1:2015</div>
          <div>EN 636-2 S</div>
          <div>E1</div>
          <div>12mm</div>
          <div className="mt-0.5 font-semibold">Bond Class 3<br/>Structural</div>
          <div className="mt-0.5">UK0836-CPR-22/F6485</div>
        </div>
      </div>
    </div>
  );

  const ReferenciaTables = () => (
    <div className="mb-4">
    <div className="flex gap-6 flex-wrap items-start text-xs">
      <table className="border-collapse">
        <thead>
          <tr><th colSpan={3} className="border border-slate-500 px-3 py-1 bg-slate-200 text-center font-bold text-[11px]">ESPESSURAS CE2+</th></tr>
          <tr className="bg-slate-50">
            <th className="border border-slate-500 px-2 py-0.5">Espessura</th>
            <th className="border border-slate-500 px-4 py-0.5 text-center">Mín.</th>
            <th className="border border-slate-500 px-4 py-0.5 text-center">Máx.</th>
          </tr>
        </thead>
        <tbody>
          {CE2_TOLERANCIAS.map(([esp, min, max]) => (
            <tr key={esp}>
              <td className="border border-slate-500 px-2 py-0.5 text-center font-medium">{esp}</td>
              <td className="border border-slate-500 px-4 py-0.5 text-center">{min}</td>
              <td className="border border-slate-500 px-4 py-0.5 text-center">{max}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex flex-col gap-4">
        <table className="border-collapse">
          <thead>
            <tr><th colSpan={4} className="border border-slate-500 px-3 py-1 bg-slate-200 text-center font-bold text-[11px]">ESPESSURAS Ps1-22</th></tr>
            <tr className="bg-slate-50">
              <th className="border border-slate-500 px-2 py-0.5">mm</th>
              <th className="border border-slate-500 px-2 py-0.5">Pol.</th>
              <th className="border border-slate-500 px-2 py-0.5">Mín.</th>
              <th className="border border-slate-500 px-2 py-0.5">Máx.</th>
            </tr>
          </thead>
          <tbody>
            {PS122.map(([mm, pol, min, max]) => (
              <tr key={mm}>
                <td className="border border-slate-500 px-2 py-0.5 text-center font-medium">{mm}</td>
                <td className="border border-slate-500 px-2 py-0.5 text-center">{pol}</td>
                <td className="border border-slate-500 px-2 py-0.5 text-center">{min}</td>
                <td className="border border-slate-500 px-2 py-0.5 text-center">{max}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <table className="border-collapse">
          <thead>
            <tr><th colSpan={3} className="border border-slate-500 px-3 py-1 bg-slate-200 text-center font-bold text-[11px]">ALTURA DOS FARDOS</th></tr>
            <tr className="bg-slate-50">
              <th className="border border-slate-500 px-2 py-0.5"></th>
              <th className="border border-slate-500 px-4 py-0.5 text-center">Mín.</th>
              <th className="border border-slate-500 px-4 py-0.5 text-center">Máx.</th>
            </tr>
          </thead>
          <tbody>
            {ALTURA_FARDOS.map(([mm, min, max]) => (
              <tr key={mm}>
                <td className="border border-slate-500 px-2 py-0.5 text-center font-medium">{mm}</td>
                <td className="border border-slate-500 px-4 py-0.5 text-center">{min}</td>
                <td className="border border-slate-500 px-4 py-0.5 text-center">{max}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="text-[10px] text-slate-600 italic">Especificações Altura dos fardos Ce4: 87cm a 90cm</div>
      </div>
      <ExemploCarimbos />
    </div>
    </div>
  );

  // ---- FORMATO ANTIGO (arquivo morto) ----
  if (!blocos) {
    return (
      <div className="overflow-x-auto">
        <ReferenciaTables />
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-400 px-1 py-1 w-14">Horas</th>
              <th className="border border-slate-400 px-1 py-1 w-20">Máquina</th>
              <th className="border border-slate-400 px-1 py-1 min-w-[80px]">Produto</th>
              <th className="border border-slate-400 px-1 py-1 min-w-[80px]">Pedido</th>
              <th className="border border-slate-400 px-1 py-1 w-20 bg-yellow-50">Fardo 1</th>
              <th className="border border-slate-400 px-1 py-1 w-20 bg-yellow-50">Fardo 2</th>
              <th className="border border-slate-400 px-1 py-1 w-24">Cliente</th>
              <th className="border border-slate-400 px-1 py-1 bg-amber-50">Carimbo Boa</th>
              <th className="border border-slate-400 px-1 py-1 bg-amber-50">Carimbo Ruim</th>
              <th className="border border-slate-400 px-1 py-1 bg-green-50 w-10">CE4</th>
              <th className="border border-slate-400 px-1 py-1 bg-green-50 w-10">CE2+</th>
              <th className="border border-slate-400 px-1 py-1 bg-green-50 w-10">FSC</th>
              <th className="border border-slate-400 px-1 py-1 bg-green-50 w-10">UKCA</th>
              <th className="border border-slate-400 px-1 py-1 bg-green-50 w-12">PS1-22</th>
              <th className="border border-slate-400 px-1 py-1 bg-blue-50">Pintura Boa</th>
              <th className="border border-slate-400 px-1 py-1 bg-blue-50">Pintura Ruim</th>
            </tr>
          </thead>
          <tbody>
            {registros.map((row, idx) => (
              <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                <td className="border border-slate-400 text-center font-medium py-0.5 text-xs">{row.hora}</td>
                <td className="border border-slate-400 text-center py-0.5 text-xs font-medium">{row.maquina}</td>
                <td className="border border-slate-400 p-0 text-center text-xs">{row.produto}</td>
                <td className="border border-slate-400 p-0 text-center text-xs">{row.pedido}</td>
                <td className="border border-slate-400 p-0 text-center text-xs bg-yellow-50/30">{row.altura_fardos}</td>
                <td className="border border-slate-400 p-0 text-center text-xs bg-yellow-50/30">{row.altura_fardos2}</td>
                <td className="border border-slate-400 p-0 text-center text-xs">{row.cliente}</td>
                <td className="border border-slate-400 p-0 text-center text-xs bg-amber-50/30">{row.carimbo_boa}</td>
                <td className="border border-slate-400 p-0 text-center text-xs bg-amber-50/30">{row.carimbo_ruim}</td>
                {['cert_ce4','cert_ce2','cert_fsc','cert_ukca','cert_ps122'].map(field => (
                  <td key={field} className="border border-slate-400 text-center bg-green-50/30">
                    <span className={`font-mono text-[11px] ${row[field] ? 'text-green-800 font-bold' : 'text-slate-400'}`}>{row[field] ? '(X)' : '( )'}</span>
                  </td>
                ))}
                <td className="border border-slate-400 p-0 text-center text-xs bg-blue-50/30">{row.pintura_boa}</td>
                <td className="border border-slate-400 p-0 text-center text-xs bg-blue-50/30">{row.pintura_ruim}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  // ---- FORMATO NOVO ----
  // Estrutura: por bloco → por máquina (3) → por chapa (CH1/CH2/CH3)
  // Horas: Lix.1 tem hora própria, Lix.2+CAL têm horaSub
  // Produto/Pedido/Cliente: rowspan = total de linhas do bloco (3 máquinas × 3 chapas = 9)
  // Máq.: rowspan = 3 (cobre as 3 chapas)
  // Carimbo/Certs/Pintura: rowspan = 3 por máquina
  // CH + Fardo1 + Fardo2: linha individual

  return (
    <div className="overflow-x-auto">
      <ReferenciaTables />
      <table className="border-collapse text-[11px]" style={{ width: 'max-content', minWidth: '100%' }}>
        <colgroup>
          <col style={{ width: 52 }} />
          <col style={{ width: 56 }} />
          <col />  {/* Produto - cresce */}
          <col />  {/* Pedido - cresce */}
          <col style={{ width: 48 }} />
          <col style={{ width: 48 }} />
          <col />  {/* Cliente - cresce */}
          <col style={{ width: 44 }} />
          <col style={{ width: 44 }} />
          <col style={{ width: 38 }} />
          <col style={{ width: 38 }} />
          <col style={{ width: 44 }} />
          <col style={{ width: 44 }} />
          <col style={{ width: 44 }} />
          <col style={{ width: 44 }} />
          <col style={{ width: 44 }} />
        </colgroup>
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-400 px-1 py-1 text-center" rowSpan={2}>Horas</th>
            <th className="border border-slate-400 px-1 py-1 text-center" rowSpan={2}>Máq.</th>
            <th className="border border-slate-400 px-1 py-1 text-center" rowSpan={2}>Produto</th>
            <th className="border border-slate-400 px-1 py-1 text-center" rowSpan={2}>Pedido</th>
            <th className="border border-slate-400 px-1 py-1 text-center bg-yellow-50" colSpan={2}>Altura dos Fardos<br/><span className="text-[9px] font-normal text-slate-500">64,3 — 92,7</span></th>
            <th className="border border-slate-400 px-1 py-1 text-center" rowSpan={2}>Cliente</th>
            <th className="border border-slate-400 px-1 py-1 text-center bg-amber-50" colSpan={2}>Legalidade Carimbo</th>
            <th className="border border-slate-400 px-1 py-1 text-center bg-green-50" colSpan={5}>Tipo Certificação</th>
            <th className="border border-slate-400 px-1 py-1 text-center bg-blue-50" colSpan={2}>Pintura nas Caixas</th>
          </tr>
          <tr className="bg-slate-100 text-[10px]">
            <th className="border border-slate-400 px-1 py-0.5 bg-yellow-50">Fardo 1</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-yellow-50">Fardo 2</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-amber-50">Boa</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-amber-50">Ruim</th>
            {CERTS.map(c => (
              <th key={c.field} className="border border-slate-400 px-1 py-0.5 bg-green-50">{c.label}</th>
            ))}
            <th className="border border-slate-400 px-1 py-0.5 bg-blue-50">Boa</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-blue-50">Ruim</th>
          </tr>
        </thead>
        <tbody>
          {blocos.map((bloco, bIdx) => {
            const bgRow = bIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40';
            const totalLinhas = bloco.sublinhas.length * 3; // 3 máquinas × 3 chapas

            // Lix.1 = sIdx 0, Lix.2 = sIdx 1, CAL = sIdx 2
            return (
              <React.Fragment key={bIdx}>
                {bloco.sublinhas.map((sub, sIdx) => {
                  const chapas = sub.chapas && sub.chapas.length === 3 ? sub.chapas : [
                    { ch: 'CH1', fardo1: '', fardo2: '' },
                    { ch: 'CH2', fardo1: '', fardo2: '' },
                    { ch: 'CH3', fardo1: '', fardo2: '' },
                  ];
                  const isLix1 = sIdx === 0;
                  const isFirstMaq = sIdx === 0;
                  // hora: Lix.1 tem bloco.hora, Lix.2 e CAL têm bloco.horaSub (agrupadas)
                  const horaCell = isLix1
                    ? <td className="border border-slate-400 text-center font-bold py-0.5 bg-slate-100 align-middle text-[11px]" rowSpan={3}>
                        {bloco.hora}
                      </td>
                    : sIdx === 1
                      ? <td className="border border-slate-400 text-center font-bold py-0.5 bg-slate-200 align-middle text-slate-600 text-[11px]" rowSpan={6}>
                          {bloco.horaSub}
                        </td>
                      : null;

                  return (
                    <React.Fragment key={`${bIdx}-${sIdx}`}>
                      {chapas.map((chapa, cIdx) => {
                        const isFirstChapa = cIdx === 0;
                        return (
                          <tr key={`${bIdx}-${sIdx}-${cIdx}`} className={bgRow} style={{ height: '28px' }}>
                            {/* Hora: aparece na primeira chapa de Lix.1 (rowspan=3) e primeira de Lix.2 (rowspan=6) */}
                            {isFirstChapa && horaCell}

                            {/* Máquina: rowspan=3 cobrindo as 3 chapas */}
                            {isFirstChapa && (
                              <td className={`border border-slate-400 text-center font-semibold py-0.5 px-1 text-[10px] align-middle ${isLix1 ? 'text-blue-700' : 'text-slate-600'}`} rowSpan={3}>
                                {sub.maquina}
                              </td>
                            )}

                            {/* Produto: rowspan=3 por sublinha, editável para todas as máquinas */}
                            {isFirstChapa && (
                              <td className="border border-slate-400 p-0" rowSpan={3}>
                                <div className="flex items-center justify-center h-full w-full" style={{ minHeight: 84 }}>
                                  {inpGrow(sub.produto ?? bloco.produto ?? '', v => updateSub(bIdx, sIdx, 'produto', v), celulasEditadas.includes(`${bIdx}:${sIdx}:produto`))}
                                </div>
                              </td>
                            )}

                            {/* Pedido: rowspan=3 por sublinha, editável para todas as máquinas */}
                            {isFirstChapa && (
                              <td className="border border-slate-400 p-0" rowSpan={3}>
                                <div className="flex items-center justify-center h-full w-full" style={{ minHeight: 84 }}>
                                  {inpGrow(sub.pedido ?? bloco.pedido ?? '', v => updateSub(bIdx, sIdx, 'pedido', v), celulasEditadas.includes(`${bIdx}:${sIdx}:pedido`))}
                                </div>
                              </td>
                            )}

                            {/* Fardo 1: rowspan=3 por sublinha */}
                            {isFirstChapa && (
                              <td className="border border-slate-400 p-0 bg-yellow-50/30 align-middle" rowSpan={3}>
                                <div className="flex items-center justify-center h-full w-full" style={{ minHeight: 84 }}>
                                  {inpGrow(sub.fardo1 ?? '', v => updateSub(bIdx, sIdx, 'fardo1', v), celulasEditadas.includes(`${bIdx}:${sIdx}:fardo1`))}
                                </div>
                              </td>
                            )}

                            {/* Fardo 2: rowspan=3 por sublinha */}
                            {isFirstChapa && (
                              <td className="border border-slate-400 p-0 bg-yellow-50/30 align-middle" rowSpan={3}>
                                <div className="flex items-center justify-center h-full w-full" style={{ minHeight: 84 }}>
                                  {inpGrow(sub.fardo2 ?? '', v => updateSub(bIdx, sIdx, 'fardo2', v), celulasEditadas.includes(`${bIdx}:${sIdx}:fardo2`))}
                                </div>
                              </td>
                            )}

                            {/* Cliente: rowspan=3 por sublinha, igual ao Produto */}
                            {isFirstChapa && (
                              <td className="border border-slate-400 p-0" rowSpan={3}>
                                <div className="flex items-center justify-center h-full w-full" style={{ minHeight: 84 }}>
                                  {inpGrow(sub.cliente ?? bloco.cliente ?? '', v => updateSub(bIdx, sIdx, 'cliente', v), celulasEditadas.includes(`${bIdx}:${sIdx}:cliente`))}
                                </div>
                              </td>
                            )}

                            {/* Carimbo Boa: rowspan=3 por sublinha */}
                            {isFirstChapa && (
                              <td rowSpan={3}
                                className={`border border-slate-400 text-center align-middle cursor-pointer select-none ${sub.carimbo_boa ? 'bg-amber-200' : 'bg-amber-50/30'}`}
                                onClick={() => !readOnly && updateSub(bIdx, sIdx, 'carimbo_boa', !sub.carimbo_boa)}>
                                <span className={`font-mono text-[11px] ${sub.carimbo_boa ? 'text-amber-800 font-bold' : 'text-slate-400'}`}>{sub.carimbo_boa ? 'X' : ''}</span>
                              </td>
                            )}

                            {/* Carimbo Ruim: rowspan=3 por sublinha */}
                            {isFirstChapa && (
                              <td rowSpan={3}
                                className={`border border-slate-400 text-center align-middle cursor-pointer select-none ${sub.carimbo_ruim ? 'bg-amber-200' : 'bg-amber-50/30'}`}
                                onClick={() => !readOnly && updateSub(bIdx, sIdx, 'carimbo_ruim', !sub.carimbo_ruim)}>
                                <span className={`font-mono text-[11px] ${sub.carimbo_ruim ? 'text-amber-800 font-bold' : 'text-slate-400'}`}>{sub.carimbo_ruim ? 'X' : ''}</span>
                              </td>
                            )}

                            {/* Certs: rowspan=3 por sublinha */}
                            {isFirstChapa && CERTS.map(({ field }) => (
                              <td key={field} rowSpan={3}
                                className={`border border-slate-400 text-center align-middle cursor-pointer select-none ${sub[field] ? 'bg-green-200' : 'bg-green-50/30'}`}
                                onClick={() => !readOnly && updateSub(bIdx, sIdx, field, !sub[field])}>
                                <span className={`font-mono text-[11px] ${sub[field] ? 'text-green-800 font-bold' : 'text-slate-400'}`}>{sub[field] ? 'X' : ''}</span>
                              </td>
                            ))}

                            {/* Pintura Boa: rowspan=3 por sublinha */}
                            {isFirstChapa && (
                              <td rowSpan={3}
                                className={`border border-slate-400 text-center align-middle cursor-pointer select-none ${sub.pintura_boa ? 'bg-blue-200' : 'bg-blue-50/30'}`}
                                onClick={() => !readOnly && updateSub(bIdx, sIdx, 'pintura_boa', !sub.pintura_boa)}>
                                <span className={`font-mono text-[11px] ${sub.pintura_boa ? 'text-blue-800 font-bold' : 'text-slate-400'}`}>{sub.pintura_boa ? 'X' : ''}</span>
                              </td>
                            )}

                            {/* Pintura Ruim: rowspan=3 por sublinha */}
                            {isFirstChapa && (
                              <td rowSpan={3}
                                className={`border border-slate-400 text-center align-middle cursor-pointer select-none ${sub.pintura_ruim ? 'bg-blue-200' : 'bg-blue-50/30'}`}
                                onClick={() => !readOnly && updateSub(bIdx, sIdx, 'pintura_ruim', !sub.pintura_ruim)}>
                                <span className={`font-mono text-[11px] ${sub.pintura_ruim ? 'text-blue-800 font-bold' : 'text-slate-400'}`}>{sub.pintura_ruim ? 'X' : ''}</span>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  );
                })}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}