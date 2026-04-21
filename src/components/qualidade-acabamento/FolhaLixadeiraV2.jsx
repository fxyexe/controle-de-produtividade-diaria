import React from 'react';

const HORARIOS_DIA = ['07:30', '09:30', '11:30', '13:30', '14:30', '15:30', '16:30'];
const HORARIOS_NOITE = ['17:30', '19:30', '20:30', '21:30', '23:30', '00:30', '01:30', '02:05'];
const MAQUINAS = ['Lix.1', 'Lix.2', 'CAL.1'];
const CHS = ['CH1', 'CH2', 'CH3'];

const MAQ_COLORS = {
  'Lix.1': { bg: 'bg-blue-50', text: 'text-blue-800', border: 'border-blue-300' },
  'Lix.2': { bg: 'bg-emerald-50', text: 'text-emerald-800', border: 'border-emerald-300' },
  'CAL.1': { bg: 'bg-orange-50', text: 'text-orange-800', border: 'border-orange-300' },
};

const CH_COLORS = ['bg-white', 'bg-slate-50', 'bg-blue-50/20'];

function buildKey(horaIdx, maqIdx) {
  return horaIdx * MAQUINAS.length + maqIdx;
}

function initRegistros(turno) {
  const horarios = turno === 'noite' ? HORARIOS_NOITE : HORARIOS_DIA;
  const rows = [];
  horarios.forEach(hora => {
    MAQUINAS.forEach(maquina => {
      rows.push({
        hora, maquina,
        produto: '', pedido: '',
        ch1_esp1: '', ch1_esp2: '', ch1_esp3: '', ch1_esp4: '', ch1_umidade_min: '', ch1_umidade_max: '',
        ch2_esp1: '', ch2_esp2: '', ch2_esp3: '', ch2_esp4: '', ch2_umidade_min: '', ch2_umidade_max: '',
        ch3_esp1: '', ch3_esp2: '', ch3_esp3: '', ch3_esp4: '', ch3_umidade_min: '', ch3_umidade_max: '',
      });
    });
  });
  return rows;
}

export default function FolhaLixadeiraV2({ registros, onChange, readOnly = false, turno = 'dia', celulasEditadas = [], onCelulaEditada }) {
  const rows = (registros && registros.length > 0) ? registros : initRegistros(turno);
  const horarios = turno === 'noite' ? HORARIOS_NOITE : HORARIOS_DIA;

  const update = (idx, field, val) => {
    const updated = rows.map((r, i) => i === idx ? { ...r, [field]: val } : r);
    onChange(updated);
    if (onCelulaEditada) onCelulaEditada(`${idx}:${field}`);
  };

  const inp = (idx, field) => {
    const val = rows[idx]?.[field] ?? '';
    const editada = celulasEditadas.includes(`${idx}:${field}`);
    return (
      <input
        value={val}
        onChange={e => update(idx, field, e.target.value)}
        readOnly={readOnly}
        className={`w-full h-6 text-[11px] text-center border-0 bg-transparent focus:outline-none focus:bg-blue-50 rounded transition-colors p-0 ${editada ? 'bg-yellow-200 focus:bg-yellow-100' : ''}`}
      />
    );
  };

  const grupos = horarios.map((hora, horaIdx) =>
    MAQUINAS.map((maq, maqIdx) => ({
      idx: buildKey(horaIdx, maqIdx),
      hora,
      maquina: maq,
    }))
  );

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-300 shadow-sm">
      <table className="w-full border-collapse text-[11px]">
        <thead>
          {/* Linha 1: grupos de colunas */}
          <tr>
            <th className="border border-slate-400 bg-slate-800 text-white font-bold px-2 py-2 text-center w-14" rowSpan={2}>
              Hora
            </th>
            <th className="border border-slate-400 bg-slate-800 text-white font-bold px-2 py-2 text-center w-16" rowSpan={2}>
              Máq.
            </th>
            <th className="border border-slate-400 bg-slate-800 text-white font-bold px-1 py-2 text-center w-8" rowSpan={2}>
              CH
            </th>
            <th className="border border-slate-400 bg-slate-800 text-white font-bold px-2 py-2 text-center min-w-[90px]" rowSpan={2}>
              Produto
            </th>
            <th className="border border-slate-400 bg-slate-800 text-white font-bold px-2 py-2 text-center min-w-[70px]" rowSpan={2}>
              Pedido
            </th>
            <th className="border border-slate-400 bg-slate-600 text-white font-bold px-2 py-1.5 text-center" colSpan={4}>
              Espessuras (mm)
            </th>
            <th className="border border-slate-400 bg-teal-700 text-white font-bold px-2 py-1.5 text-center" colSpan={2}>
              Umidade %
            </th>
          </tr>
          {/* Linha 2: sub-colunas */}
          <tr>
            {['Esp.1', 'Esp.2', 'Esp.3', 'Esp.4'].map(label => (
              <th key={label} className="border border-slate-400 bg-slate-100 text-slate-700 font-semibold px-1 py-1 text-center w-12">
                {label}
              </th>
            ))}
            <th className="border border-slate-400 bg-teal-50 text-teal-800 font-semibold px-1 py-1 text-center w-14">Mín.</th>
            <th className="border border-slate-400 bg-teal-50 text-teal-800 font-semibold px-1 py-1 text-center w-14">Máx.</th>
          </tr>
        </thead>
        <tbody>
          {grupos.map((maquinas, horaIdx) =>
            maquinas.map((item, maqIdx) => {
              const { idx, hora, maquina } = item;
              const isFirstMaq = maqIdx === 0;
              const isLastMaq = maqIdx === MAQUINAS.length - 1;
              const maqColor = MAQ_COLORS[maquina];

              return CHS.map((ch, chIdx) => {
                const chKey = `ch${chIdx + 1}`;
                const isFirstCh = chIdx === 0;
                const isLastCh = chIdx === CHS.length - 1;
                const isGroupStart = isFirstMaq && isFirstCh;
                const isGroupEnd = isLastMaq && isLastCh;
                const rowBg = CH_COLORS[chIdx];
                const groupTopClass = isFirstMaq && isFirstCh ? 'border-t-2 border-t-slate-500' : '';
                const groupBottomClass = isLastMaq && isLastCh ? 'border-b-2 border-b-slate-500' : '';

                return (
                  <tr key={`${idx}-${ch}`} className={rowBg}>
                    {/* Hora */}
                    {isGroupStart && (
                      <td
                        className="border-2 border-slate-500 bg-slate-700 text-white text-center font-bold align-middle text-xs py-1"
                        rowSpan={MAQUINAS.length * CHS.length}
                      >
                        {hora}
                      </td>
                    )}

                    {/* Máquina */}
                    {isFirstCh && (
                      <td
                        className={`border border-slate-300 text-center font-bold align-middle text-[11px] px-1 ${maqColor.bg} ${maqColor.text} ${groupTopClass} ${groupBottomClass}`}
                        rowSpan={CHS.length}
                      >
                        {maquina}
                      </td>
                    )}

                    {/* CH */}
                    <td className={`border border-slate-300 text-center text-[10px] font-semibold text-slate-500 px-1 ${groupTopClass} ${groupBottomClass}`}>
                      {ch}
                    </td>

                    {/* Produto */}
                    {isFirstCh && (
                      <td
                        className={`border border-slate-300 p-0 ${groupTopClass} ${isLastMaq && isLastCh ? groupBottomClass : ''}`}
                        rowSpan={CHS.length}
                      >
                        {inp(idx, 'produto')}
                      </td>
                    )}

                    {/* Pedido */}
                    {isFirstCh && (
                      <td
                        className={`border border-slate-300 p-0 ${groupTopClass} ${isLastMaq && isLastCh ? groupBottomClass : ''}`}
                        rowSpan={CHS.length}
                      >
                        {inp(idx, 'pedido')}
                      </td>
                    )}

                    {/* Espessuras */}
                    <td className={`border border-slate-300 p-0 ${groupTopClass} ${groupBottomClass}`}>{inp(idx, `${chKey}_esp1`)}</td>
                    <td className={`border border-slate-300 p-0 ${groupTopClass} ${groupBottomClass}`}>{inp(idx, `${chKey}_esp2`)}</td>
                    <td className={`border border-slate-300 p-0 ${groupTopClass} ${groupBottomClass}`}>{inp(idx, `${chKey}_esp3`)}</td>
                    <td className={`border border-slate-300 p-0 ${groupTopClass} ${groupBottomClass}`}>{inp(idx, `${chKey}_esp4`)}</td>

                    {/* Umidade */}
                    <td className={`border border-slate-300 p-0 bg-teal-50/40 ${groupTopClass} ${groupBottomClass}`}>{inp(idx, `${chKey}_umidade_min`)}</td>
                    <td className={`border border-slate-300 p-0 bg-teal-50/40 ${groupTopClass} ${groupBottomClass}`}>{inp(idx, `${chKey}_umidade_max`)}</td>
                  </tr>
                );
              });
            })
          )}
        </tbody>
      </table>
    </div>
  );
}