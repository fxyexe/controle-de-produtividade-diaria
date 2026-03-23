import React from 'react';
import { Input } from "@/components/ui/input";

const SLOTS = [
  { hora: '07:30', maquinas: ['Lix.1'] },
  { hora: '07:40', maquinas: ['Lix.2', 'CAL'] },
  { hora: '09:30', maquinas: ['Lix.1'] },
  { hora: '09:35', maquinas: ['Lix.2', 'CAL'] },
  { hora: '11:30', maquinas: ['Lix.1'] },
  { hora: '11:35', maquinas: ['Lix.2', 'CAL'] },
  { hora: '13:30', maquinas: ['Lix.1'] },
  { hora: '13:40', maquinas: ['Lix.2', 'CAL'] },
  { hora: '14:30', maquinas: ['Lix.1'] },
  { hora: '14:35', maquinas: ['Lix.2', 'CAL'] },
  { hora: '15:30', maquinas: ['Lix.1'] },
  { hora: '15:35', maquinas: ['Lix.2', 'CAL'] },
  { hora: '16:30', maquinas: ['Lix.1'] },
  { hora: '16:35', maquinas: ['Lix.2', 'CAL'] },
];
const CALIBRES = ['CH1', 'CH2', 'CH3'];

function initRows() {
  const rows = [];
  SLOTS.forEach(slot => {
    slot.maquinas.forEach(maq => {
      CALIBRES.forEach(cal => {
        rows.push({
          hora: slot.hora,
          maquina: maq,
          calibre: cal,
          selecionado: false,
          produto: '',
          pedido: '',
          esp1: '', esp2: '', esp3: '', esp4: '', esp5: '',
          umidade: ''
        });
      });
    });
  });
  return rows;
}

// Build grouped structure: [ { hora, firstIdx, totalRows, maquinas: [ { maq, firstIdx, hasCheckbox, rows: [{idx,row}] } ] } ]
function buildGroups(rows) {
  const groups = [];
  let i = 0;
  while (i < rows.length) {
    const hora = rows[i].hora;
    const horaGroup = { hora, firstIdx: i, maquinas: [] };
    while (i < rows.length && rows[i].hora === hora) {
      const maq = rows[i].maquina;
      const maqGroup = { maq, firstIdx: i, hasCheckbox: maq !== 'Lix.1', rows: [] };
      while (i < rows.length && rows[i].hora === hora && rows[i].maquina === maq) {
        maqGroup.rows.push({ idx: i, row: rows[i] });
        i++;
      }
      horaGroup.maquinas.push(maqGroup);
    }
    horaGroup.totalRows = horaGroup.maquinas.reduce((acc, m) => acc + m.rows.length, 0);
    groups.push(horaGroup);
  }
  return groups;
}

export default function FolhaLixadeira({ registros = [], onChange, readOnly = false }) {
  const rows = registros.length ? registros : initRows();

  const update = (idx, field, val) => {
    onChange(rows.map((r, i) => i === idx ? { ...r, [field]: val } : r));
  };

  const toggleSelecionado = (firstIdx) => {
    if (readOnly) return;
    const current = rows[firstIdx]?.selecionado;
    onChange(rows.map((r, i) =>
      (i === firstIdx || i === firstIdx + 1 || i === firstIdx + 2) ? { ...r, selecionado: !current } : r
    ));
  };

  const inp = (idx, field) => (
    <Input value={rows[idx]?.[field] ?? ''} onChange={e => update(idx, field, e.target.value)}
      readOnly={readOnly}
      className="w-full h-6 text-xs border-0 rounded-none text-center p-0 focus:ring-1 focus:ring-blue-400" />
  );

  // Shared large input spanning full hora block — uses firstIdx of hora
  const inpLarge = (firstIdx, field, rowSpan) => (
    <td rowSpan={rowSpan} className="border border-slate-400 p-0 align-top">
      {readOnly
        ? <div className="text-xs text-center p-1 min-h-[20px]">{rows[firstIdx]?.[field] ?? ''}</div>
        : <textarea
            value={rows[firstIdx]?.[field] ?? ''}
            onChange={e => update(firstIdx, field, e.target.value)}
            className="w-full h-full text-xs border-0 rounded-none text-center p-0.5 resize-none focus:ring-1 focus:ring-blue-400 bg-transparent"
            style={{ minHeight: `${rowSpan * 22}px` }}
          />
      }
    </td>
  );

  const groups = buildGroups(rows);

  return (
    <div className="overflow-x-auto">
      {/* Reference tables */}
      <div className="flex gap-6 mb-4 flex-wrap">
        <table className="border-collapse text-xs">
          <thead>
            <tr><th colSpan={4} className="border border-slate-400 px-3 py-1 bg-slate-100 text-center font-semibold">Especificações espessura PS1-22</th></tr>
            <tr className="bg-slate-50">
              <th className="border border-slate-400 px-2 py-0.5 text-center" colSpan={2}>Espessura Nominal</th>
              <th className="border border-slate-400 px-2 py-0.5 text-center" colSpan={2}>Tolerância</th>
            </tr>
            <tr className="bg-slate-50">
              <th className="border border-slate-400 px-2 py-0.5">mm</th>
              <th className="border border-slate-400 px-2 py-0.5">Pol</th>
              <th className="border border-slate-400 px-2 py-0.5">Mín.</th>
              <th className="border border-slate-400 px-2 py-0.5">Máx.</th>
            </tr>
          </thead>
          <tbody>
            {[['12','15/32','11,2','12,7'],['15','19/32','14,3','15,9'],['18','23/32','17,5','19']].map(r => (
              <tr key={r[0]}>{r.map((v,j) => <td key={j} className="border border-slate-400 px-2 py-0.5 text-center">{v}</td>)}</tr>
            ))}
          </tbody>
        </table>

        <table className="border-collapse text-xs">
          <thead>
            <tr><th className="border border-slate-400 px-6 py-1 bg-slate-100 text-center font-semibold">Especificações espessura CE4</th></tr>
          </thead>
          <tbody>
            <tr><td className="border border-slate-400 px-6 py-3 text-center font-semibold text-base">± 0,7mm</td></tr>
          </tbody>
        </table>

        <table className="border-collapse text-xs">
          <thead>
            <tr>
              <th className="border border-slate-400 px-3 py-0.5 bg-slate-100 text-center">Espessura do painel (EN 315)</th>
              <th colSpan={2} className="border border-slate-400 px-3 py-0.5 bg-slate-100 text-center">Tolerância (mm)</th>
            </tr>
            <tr className="bg-slate-50">
              <th className="border border-slate-400 px-2 py-0.5 text-center">CE2+</th>
              <th className="border border-slate-400 px-2 py-0.5 text-center">Mín.</th>
              <th className="border border-slate-400 px-2 py-0.5 text-center">Máx.</th>
            </tr>
          </thead>
          <tbody>
            {[['9','8,33','9,47'],['12','11,24','12,56'],['15','14,15','15,65'],['18','17,06','18,74'],['20','19','20,8'],['21','19,97','21,83'],['22','20,94','22,86'],['24','22,88','24,92'],['27','25,25','27,81'],['30','28,1','30,9']].map(r => (
              <tr key={r[0]}>{r.map((v,j) => <td key={j} className="border border-slate-400 px-2 py-0.5 text-center">{v}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Main table */}
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-400 px-2 py-1.5 w-14">Horas</th>
            <th className="border border-slate-400 px-1 py-1.5 w-20"></th>
            <th className="border border-slate-400 px-1 py-1.5 w-10">CH</th>
            <th className="border border-slate-400 px-2 py-1.5">Produto</th>
            <th className="border border-slate-400 px-2 py-1.5 w-20">Pedido</th>
            <th className="border border-slate-400 px-1 py-1.5 w-12">Esp.1</th>
            <th className="border border-slate-400 px-1 py-1.5 w-12">Esp.2</th>
            <th className="border border-slate-400 px-1 py-1.5 w-12">Esp.3</th>
            <th className="border border-slate-400 px-1 py-1.5 w-12">Esp.4</th>
            <th className="border border-slate-400 px-1 py-1.5 w-12">Esp.5</th>
            <th className="border border-slate-400 px-1 py-1.5 w-16">Umidade</th>
          </tr>
        </thead>
        <tbody>
          {groups.map((horaGroup) => {
            // Flatten all rows in this hora group for rendering
            const allRows = horaGroup.maquinas.flatMap(m => m.rows);
            const horaFirstIdx = horaGroup.firstIdx;
            const horaTotal = horaGroup.totalRows;

            return horaGroup.maquinas.map((maqGroup, maqIdx) => {
              const isSelecionado = rows[maqGroup.firstIdx]?.selecionado;
              const isFirst = maqIdx === 0;

              return maqGroup.rows.map(({ idx, row }, calIdx) => {
                const isVeryFirst = isFirst && calIdx === 0;
                const isMaqFirst = calIdx === 0;

                return (
                  <tr key={idx} className="hover:bg-blue-50/20">
                    {/* Hora — spans full hora block */}
                    {isVeryFirst && (
                      <td rowSpan={horaTotal}
                        className="border border-slate-400 text-center font-semibold bg-slate-50 align-middle text-xs">
                        {horaGroup.hora}
                      </td>
                    )}

                    {/* Máquina — spans 3 calibres */}
                    {isMaqFirst && (
                      <td rowSpan={3}
                        className={`border border-slate-400 text-center align-middle text-[11px] font-medium select-none
                          ${maqGroup.hasCheckbox
                            ? isSelecionado ? 'bg-blue-100 cursor-pointer hover:bg-blue-200' : 'bg-white cursor-pointer hover:bg-slate-100'
                            : 'bg-slate-50/50'}`}
                        onClick={() => maqGroup.hasCheckbox && toggleSelecionado(maqGroup.firstIdx)}>
                        {maqGroup.hasCheckbox ? (
                          <div className="flex flex-col items-center gap-0.5 py-1">
                            <span>{maqGroup.maq}</span>
                            <span className={`font-bold text-sm leading-none ${isSelecionado ? 'text-blue-700' : 'text-slate-400'}`}>
                              {isSelecionado ? '(X)' : '( )'}
                            </span>
                          </div>
                        ) : (
                          <span>{maqGroup.maq}</span>
                        )}
                      </td>
                    )}

                    {/* CH — individual per row */}
                    <td className="border border-slate-400 text-center text-[10px] py-0.5 bg-slate-50/30 font-medium">
                      {row.calibre}
                    </td>

                    {/* Produto — spans full hora block, only on very first row */}
                    {isVeryFirst && inpLarge(horaFirstIdx, 'produto', horaTotal)}

                    {/* Pedido — spans full hora block */}
                    {isVeryFirst && inpLarge(horaFirstIdx, 'pedido', horaTotal)}

                    {/* Espessuras — individual per CH row */}
                    <td className="border border-slate-400 p-0">{inp(idx, 'esp1')}</td>
                    <td className="border border-slate-400 p-0">{inp(idx, 'esp2')}</td>
                    <td className="border border-slate-400 p-0">{inp(idx, 'esp3')}</td>
                    <td className="border border-slate-400 p-0">{inp(idx, 'esp4')}</td>
                    <td className="border border-slate-400 p-0">{inp(idx, 'esp5')}</td>

                    {/* Umidade — spans full hora block */}
                    {isVeryFirst && inpLarge(horaFirstIdx, 'umidade', horaTotal)}
                  </tr>
                );
              });
            });
          })}
        </tbody>
      </table>
    </div>
  );
}