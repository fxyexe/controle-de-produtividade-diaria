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
        rows.push({ hora: slot.hora, maquina: maq, calibre: cal, selecionado: false,
          produto: '', pedido: '', esp1: '', esp2: '', esp3: '', esp4: '', esp5: '', umidade: '' });
      });
    });
  });
  return rows;
}

// Pair consecutive slots into hora-groups: [slot_lix1, slot_lix2_cal] → one hora-group
// Each hora-group: { hora, slots: [...], firstRowIdx, totalRows }
function buildHoraGroups(rows) {
  // Group by unique hora in order
  const horaMap = {};
  const horaOrder = [];
  rows.forEach((r, idx) => {
    if (!horaMap[r.hora]) { horaMap[r.hora] = []; horaOrder.push(r.hora); }
    horaMap[r.hora].push({ idx, row: r });
  });

  // Pair consecutive Lix.1 hora with its Lix.2/CAL hora
  const groups = [];
  for (let i = 0; i < horaOrder.length; i++) {
    const hora1 = horaOrder[i];
    const rows1 = horaMap[hora1];
    const maq1 = rows1[0]?.row?.maquina;

    // If this hora is Lix.1, pair with next (Lix.2+CAL)
    if (maq1 === 'Lix.1' && i + 1 < horaOrder.length) {
      const hora2 = horaOrder[i + 1];
      const rows2 = horaMap[hora2];
      const allRows = [...rows1, ...rows2];
      groups.push({
        label: hora1,    // show Lix.1 hora as the label
        hora2: hora2,
        allRows,
        firstRowIdx: rows1[0].idx,
        totalRows: allRows.length,
        maqBlocks: [
          { maq: 'Lix.1', hasCheckbox: false, firstIdx: rows1[0].idx, rows: rows1 },
          ...(() => {
            const m = {};
            rows2.forEach(r => {
              if (!m[r.row.maquina]) m[r.row.maquina] = { maq: r.row.maquina, hasCheckbox: true, firstIdx: r.idx, rows: [] };
              m[r.row.maquina].rows.push(r);
            });
            return Object.values(m);
          })()
        ]
      });
      i++; // skip next hora
    }
  }
  return groups;
}

export default function FolhaLixadeira({ registros = [], onChange, readOnly = false }) {
  const rows = registros.length ? registros : initRows();

  const update = (idx, field, val) => onChange(rows.map((r, i) => i === idx ? { ...r, [field]: val } : r));

  const toggleSel = (firstIdx) => {
    if (readOnly) return;
    const cur = rows[firstIdx]?.selecionado;
    onChange(rows.map((r, i) => (i === firstIdx || i === firstIdx + 1 || i === firstIdx + 2) ? { ...r, selecionado: !cur } : r));
  };

  const inp = (idx, field) => (
    <Input value={rows[idx]?.[field] ?? ''} onChange={e => update(idx, field, e.target.value)}
      readOnly={readOnly}
      className="w-full h-6 text-xs border-0 rounded-none text-center p-0 focus:ring-1 focus:ring-blue-400" />
  );

  const groups = buildHoraGroups(rows);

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
          {groups.map((group) => {
            const totalRows = group.totalRows;
            const firstIdx = group.firstRowIdx;
            const rowHeight = `${totalRows * 22}px`;

            // Flatten all rows in order, tracking position
            let globalRowCount = 0;

            return group.maqBlocks.map((maqBlock, maqIdx) => {
              const isSel = rows[maqBlock.firstIdx]?.selecionado;

              return maqBlock.rows.map(({ idx, row }, calIdx) => {
                const isAbsFirst = maqIdx === 0 && calIdx === 0;
                const isMaqFirst = calIdx === 0;
                globalRowCount++;

                return (
                  <tr key={idx}>
                    {/* Hora label — spans all rows in this pair-group */}
                    {isAbsFirst && (
                      <td rowSpan={totalRows}
                        className="border border-slate-400 text-center font-semibold bg-slate-50 align-middle text-xs w-14">
                        <div>{group.label}</div>
                        {group.hora2 && <div className="text-slate-400 text-[10px] mt-1">{group.hora2}</div>}
                      </td>
                    )}

                    {/* Máquina — rowspan 3 per calibre block */}
                    {isMaqFirst && (
                      <td rowSpan={3}
                        className={`border border-slate-400 text-center align-middle text-[11px] font-medium select-none
                          ${maqBlock.hasCheckbox
                            ? isSel ? 'bg-blue-100 cursor-pointer hover:bg-blue-200' : 'bg-white cursor-pointer hover:bg-slate-100'
                            : 'bg-slate-50/50'}`}
                        onClick={() => maqBlock.hasCheckbox && toggleSel(maqBlock.firstIdx)}>
                        {maqBlock.hasCheckbox ? (
                          <div className="flex flex-col items-center gap-0.5 py-1">
                            <span>{maqBlock.maq}</span>
                            <span className={`font-bold text-sm ${isSel ? 'text-blue-700' : 'text-slate-400'}`}>
                              {isSel ? '(X)' : '( )'}
                            </span>
                          </div>
                        ) : <span>{maqBlock.maq}</span>}
                      </td>
                    )}

                    {/* CH */}
                    <td className="border border-slate-400 text-center text-[10px] py-0.5 bg-slate-50/30 font-medium">
                      {row.calibre}
                    </td>

                    {/* Produto — spans ALL rows of this hora group */}
                    {isAbsFirst && (
                      <td rowSpan={totalRows} className="border border-slate-400 p-0 align-top">
                        <textarea value={rows[firstIdx]?.produto ?? ''}
                          onChange={e => update(firstIdx, 'produto', e.target.value)}
                          readOnly={readOnly}
                          className="w-full text-xs border-0 rounded-none text-center p-1 resize-none focus:ring-1 focus:ring-blue-400 bg-transparent"
                          style={{ height: rowHeight }} />
                      </td>
                    )}

                    {/* Pedido — spans ALL rows */}
                    {isAbsFirst && (
                      <td rowSpan={totalRows} className="border border-slate-400 p-0 align-top">
                        <textarea value={rows[firstIdx]?.pedido ?? ''}
                          onChange={e => update(firstIdx, 'pedido', e.target.value)}
                          readOnly={readOnly}
                          className="w-full text-xs border-0 rounded-none text-center p-1 resize-none focus:ring-1 focus:ring-blue-400 bg-transparent"
                          style={{ height: rowHeight }} />
                      </td>
                    )}

                    {/* Espessuras — individual per CH row */}
                    <td className="border border-slate-400 p-0">{inp(idx, 'esp1')}</td>
                    <td className="border border-slate-400 p-0">{inp(idx, 'esp2')}</td>
                    <td className="border border-slate-400 p-0">{inp(idx, 'esp3')}</td>
                    <td className="border border-slate-400 p-0">{inp(idx, 'esp4')}</td>
                    <td className="border border-slate-400 p-0">{inp(idx, 'esp5')}</td>

                    {/* Umidade — spans ALL rows */}
                    {isAbsFirst && (
                      <td rowSpan={totalRows} className="border border-slate-400 p-0 align-top">
                        <textarea value={rows[firstIdx]?.umidade ?? ''}
                          onChange={e => update(firstIdx, 'umidade', e.target.value)}
                          readOnly={readOnly}
                          className="w-full text-xs border-0 rounded-none text-center p-1 resize-none focus:ring-1 focus:ring-blue-400 bg-transparent"
                          style={{ height: rowHeight }} />
                      </td>
                    )}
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