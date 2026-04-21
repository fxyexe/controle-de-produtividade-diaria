import React from 'react';
import { Input } from "@/components/ui/input";

// Cada horário tem 3 máquinas (Lix.1, Lix.2, CAL.1), cada uma com 3 canais (CH1, CH2, CH3)
// Estrutura do registro: { hora, maquina, produto, pedido, ch1_esp1..ch1_esp5, ch1_umidade, ch2_..., ch3_... }

const HORARIOS_DIA = ['07:30', '09:30', '11:30', '13:30', '14:30', '15:30', '16:30'];
const HORARIOS_NOITE = ['17:30', '17:40', '19:30', '19:35', '20:30', '20:35', '21:30', '21:35', '23:30', '23:35', '00:30', '00:35', '01:30', '01:35'];
const MAQUINAS = ['Lix.1', 'Lix.2', 'CAL.1'];
const CHS = ['CH1', 'CH2', 'CH3'];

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

  const inp = (idx, field, grow = false) => {
    const val = rows[idx]?.[field] ?? '';
    const editada = celulasEditadas.includes(`${idx}:${field}`);
    const bgClass = editada ? 'bg-yellow-200' : 'bg-transparent';
    if (grow) return (
      <input
        value={val}
        onChange={e => update(idx, field, e.target.value)}
        readOnly={readOnly}
        size={Math.max(8, String(val).length + 1)}
        className={`h-5 text-xs border-0 rounded-none text-center p-0 focus:outline-none focus:ring-1 focus:ring-blue-400 w-full ${bgClass}`}
      />
    );
    return (
      <Input
        value={val}
        onChange={e => update(idx, field, e.target.value)}
        readOnly={readOnly}
        className={`w-full h-5 text-xs border-0 rounded-none text-center p-0 focus:ring-1 focus:ring-blue-400 ${bgClass}`}
      />
    );
  };

  // Agrupa rows por horário: cada horário = 3 máquinas × índice global
  const grupos = horarios.map((hora, horaIdx) => {
    return MAQUINAS.map((maq, maqIdx) => ({
      idx: buildKey(horaIdx, maqIdx),
      hora,
      maquina: maq,
    }));
  });

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-slate-200 text-center">
            <th className="border border-slate-500 px-1 py-1 w-14" rowSpan={2}>Horas</th>
            <th className="border border-slate-500 px-1 py-1 w-16" rowSpan={2}>Máq.</th>
            <th className="border border-slate-500 px-1 py-1 w-6" rowSpan={2}>CH</th>
            <th className="border border-slate-500 px-1 py-1 min-w-[90px]" rowSpan={2}>Produto</th>
            <th className="border border-slate-500 px-1 py-1 min-w-[70px]" rowSpan={2}>Pedido</th>
            <th className="border border-slate-500 px-1 py-1 text-center" colSpan={4}>Espessuras (mm)</th>
            <th className="border border-slate-500 px-1 py-1 text-center" colSpan={2}>Umidade %</th>
          </tr>
          <tr className="bg-slate-100 text-center">
            <th className="border border-slate-500 px-1 py-1 w-12">Esp.1</th>
            <th className="border border-slate-500 px-1 py-1 w-12">Esp.2</th>
            <th className="border border-slate-500 px-1 py-1 w-12">Esp.3</th>
            <th className="border border-slate-500 px-1 py-1 w-12">Esp.4</th>
            <th className="border border-slate-500 px-1 py-1 w-14">Mín.</th>
            <th className="border border-slate-500 px-1 py-1 w-14">Máx.</th>
          </tr>
        </thead>
        <tbody>
          {grupos.map((maquinas, horaIdx) => (
            maquinas.map((item, maqIdx) => {
              const { idx, hora, maquina } = item;
              const row = rows[idx] || {};
              const isFirstMaq = maqIdx === 0;
              const isLastMaq = maqIdx === MAQUINAS.length - 1;
              const topBorder = isFirstMaq ? 'border-t-2 border-t-slate-600' : '';
              const bottomBorder = isLastMaq ? 'border-b-2 border-b-slate-600' : '';

              return CHS.map((ch, chIdx) => {
                const chKey = `ch${chIdx + 1}`;
                const isFirstCh = chIdx === 0;
                const isLastCh = chIdx === CHS.length - 1;
                const rowSpanNeeded = isFirstMaq && isFirstCh ? MAQUINAS.length * CHS.length : undefined;
                const maqRowSpan = isFirstCh ? CHS.length : undefined;

                return (
                  <tr key={`${idx}-${ch}`} className={chIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/30'}>
                    {/* Hora: rowSpan = total de sub-linhas no grupo horário */}
                    {isFirstMaq && isFirstCh && (
                      <td
                        className="border-2 border-slate-600 text-center font-bold bg-slate-100 align-middle text-xs"
                        rowSpan={MAQUINAS.length * CHS.length}
                      >
                        {hora}
                      </td>
                    )}
                    {/* Máquina: rowSpan = 3 (CH1, CH2, CH3) */}
                    {isFirstCh && (
                      <td
                        className={`border border-slate-400 text-center font-semibold bg-slate-50 align-middle text-xs border-l-2 border-l-slate-600 ${isFirstMaq ? topBorder : ''} ${isLastMaq && isLastCh ? bottomBorder : ''}`}
                        rowSpan={CHS.length}
                      >
                        {maquina}
                      </td>
                    )}
                    {/* CH label */}
                    <td className={`border border-slate-400 text-center text-[10px] font-medium bg-slate-50/50 ${isFirstMaq && isFirstCh ? topBorder : ''} ${isLastMaq && isLastCh ? bottomBorder : ''}`}>
                      {ch}
                    </td>
                    {/* Produto: rowSpan = 3 (apenas no CH1) */}
                    {isFirstCh && (
                      <td className={`border border-slate-400 p-0 ${isFirstMaq ? topBorder : ''} ${isLastMaq && isLastCh ? bottomBorder : ''}`} rowSpan={CHS.length}>
                        {inp(idx, 'produto', true)}
                      </td>
                    )}
                    {/* Pedido: rowSpan = 3 */}
                    {isFirstCh && (
                      <td className={`border border-slate-400 p-0 ${isFirstMaq ? topBorder : ''} ${isLastMaq && isLastCh ? bottomBorder : ''}`} rowSpan={CHS.length}>
                        {inp(idx, 'pedido', true)}
                      </td>
                    )}
                    {/* Espessuras por canal */}
                    <td className="border border-slate-400 p-0">{inp(idx, `${chKey}_esp1`)}</td>
                    <td className="border border-slate-400 p-0">{inp(idx, `${chKey}_esp2`)}</td>
                    <td className="border border-slate-400 p-0">{inp(idx, `${chKey}_esp3`)}</td>
                    <td className="border border-slate-400 p-0">{inp(idx, `${chKey}_esp4`)}</td>
                    {/* Umidade por canal */}
                    <td className="border border-slate-400 p-0">{inp(idx, `${chKey}_umidade_min`)}</td>
                    <td className="border border-slate-400 border-r-2 border-r-slate-600 p-0">{inp(idx, `${chKey}_umidade_max`)}</td>
                  </tr>
                );
              });
            })
          ))}
        </tbody>
      </table>
    </div>
  );
}