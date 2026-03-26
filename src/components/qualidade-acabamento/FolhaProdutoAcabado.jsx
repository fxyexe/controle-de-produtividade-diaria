import React from 'react';
import { Input } from "@/components/ui/input";

// Paired slots: Lix.1 alone, then Lix.2+CAL together
const SLOT_PAIRS = [
  [{ hora: '07:30', maquinas: ['Lix.1'] }, { hora: '07:40', maquinas: ['Lix.2', 'CAL'] }],
  [{ hora: '09:30', maquinas: ['Lix.1'] }, { hora: '09:40', maquinas: ['Lix.2', 'CAL'] }],
  [{ hora: '11:30', maquinas: ['Lix.1'] }, { hora: '11:40', maquinas: ['Lix.2', 'CAL'] }],
  [{ hora: '13:30', maquinas: ['Lix.1'] }, { hora: '13:40', maquinas: ['Lix.2', 'CAL'] }],
  [{ hora: '14:30', maquinas: ['Lix.1'] }, { hora: '14:40', maquinas: ['Lix.2', 'CAL'] }],
  [{ hora: '15:30', maquinas: ['Lix.1'] }, { hora: '15:40', maquinas: ['Lix.2', 'CAL'] }],
  [{ hora: '16:30', maquinas: ['Lix.1'] }, { hora: '16:40', maquinas: ['Lix.2', 'CAL'] }],
];

function initRows() {
  const rows = [];
  SLOT_PAIRS.forEach(pair => {
    pair.forEach(slot => {
      slot.maquinas.forEach(maq => {
        rows.push({
          hora: slot.hora, maquina: maq, selecionado: false,
          produto: '', pedido: '',
          altura_fardos: '', altura_fardos_b: '', altura_fardos2: '', altura_fardos2_b: '', cliente: '',
          carimbo_boa: '', carimbo_boa_b: '', carimbo_ruim: '', carimbo_ruim_b: '',
          cert_ce4: false, cert_ce2: false, cert_fsc: false, cert_ukca: false, cert_ps122: false,
          pintura_boa: '', pintura_boa_b: '', pintura_ruim: '', pintura_ruim_b: '',
        });
      });
    });
  });
  return rows;
}

// Build slot groups (each hora = 1 group), paired for shared produto/pedido
function buildGroups(rows) {
  const slotMap = {};
  const slotOrder = [];
  rows.forEach((r, idx) => {
    if (!slotMap[r.hora]) { slotMap[r.hora] = []; slotOrder.push(r.hora); }
    slotMap[r.hora].push({ idx, row: r });
  });

  // Pair slots: Lix.1 hora + next hora (Lix.2/CAL)
  const groups = [];
  for (let i = 0; i < slotOrder.length; i++) {
    const hora = slotOrder[i];
    const slotRows = slotMap[hora];
    const isLix1 = slotRows[0]?.row?.maquina === 'Lix.1';

    if (isLix1 && i + 1 < slotOrder.length) {
      const hora2 = slotOrder[i + 1];
      const slot2Rows = slotMap[hora2];
      const allRows = [...slotRows, ...slot2Rows];
      const pairFirstIdx = slotRows[0].idx;

      groups.push({
        slots: [
          { hora, rows: slotRows, maqBlocks: [{ maq: 'Lix.1', hasCheckbox: false, firstIdx: slotRows[0].idx, rows: slotRows }] },
          {
            hora: hora2, rows: slot2Rows,
            maqBlocks: (() => {
              const m = {};
              const order = [];
              slot2Rows.forEach(({ idx, row }) => {
                if (!m[row.maquina]) { m[row.maquina] = { maq: row.maquina, hasCheckbox: true, firstIdx: idx, rows: [] }; order.push(row.maquina); }
                m[row.maquina].rows.push({ idx, row });
              });
              return order.map(maq => m[maq]);
            })()
          }
        ],
        pairFirstIdx,
        pairTotalRows: allRows.length,
        pairRowHeight: `${allRows.length * 24}px`,
      });
      i++;
    }
  }
  return groups;
}

// Tolerâncias CE2+
const CE2_TOLERANCIAS = [
  ['9mm','83,3','94,7'],['12mm','84,3','94,2'],['15mm','84,9','93,9'],['18mm','85,3','93,7'],
  ['20mm','85,5','93,6'],['21mm','85,5','93,9'],['22mm','85,8','91,4'],['24mm','86,9','94,7'],
  ['27mm','90,9','91,8'],['30mm','84,3','92,7'],
];
const PS122 = [['12mm','15/32','11,2','12,7'],['15mm','19/32','14,3','15,9'],['18mm','23/32','17,5','19,0']];
const ALTURA_FARDOS = [['12mm','86,0','95,0'],['15mm','86,0','95,0'],['18mm','87,5','95,0']];

export default function FolhaProdutoAcabado({ registros = [], onChange, readOnly = false }) {
  const rows = registros.length ? registros : initRows();

  const update = (idx, field, val) => onChange(rows.map((r, i) => i === idx ? { ...r, [field]: val } : r));

  const toggleSel = (firstIdx) => {
    if (readOnly) return;
    const cur = rows[firstIdx]?.selecionado;
    onChange(rows.map((r, i) => i === firstIdx ? { ...r, selecionado: !cur } : r));
  };

  const toggle = (idx, field) => {
    if (readOnly) return;
    update(idx, field, !rows[idx]?.[field]);
  };

  const inp = (idx, field, w = 'w-full') => (
    <Input value={rows[idx]?.[field] ?? ''} onChange={e => update(idx, field, e.target.value)}
      readOnly={readOnly}
      className={`${w} h-6 text-xs border-0 rounded-none text-center p-0 focus:ring-1 focus:ring-blue-400`} />
  );

  const groups = buildGroups(rows);

  return (
    <div className="overflow-x-auto">
      {/* Reference tables */}
      <div className="flex gap-6 mb-4 flex-wrap items-start text-xs">
        <table className="border-collapse">
          <thead>
            <tr><th colSpan={3} className="border border-slate-500 px-3 py-1 bg-slate-200 text-center font-bold text-[11px]">ESPESSURAS</th></tr>
            <tr className="bg-slate-100">
              <th className="border border-slate-500 px-2 py-0.5">ESPESSURAS</th>
              <th colSpan={2} className="border border-slate-500 px-2 py-0.5 text-center">Tolerâncias (cm) CE2+</th>
            </tr>
            <tr className="bg-slate-50">
              <th className="border border-slate-500 px-2 py-0.5"></th>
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
                <th className="border border-slate-500 px-2 py-0.5 text-center">mm</th>
                <th className="border border-slate-500 px-2 py-0.5 text-center">Pol.</th>
                <th className="border border-slate-500 px-2 py-0.5 text-center">Mín.</th>
                <th className="border border-slate-500 px-2 py-0.5 text-center">Máx.</th>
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
                <th className="border border-slate-500 px-2 py-0.5 text-center"></th>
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
      </div>

      {/* Main table */}
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-400 px-1 py-1 w-14" rowSpan={2}>Horas</th>
            <th className="border border-slate-400 px-1 py-1 w-20" rowSpan={2}>Máquina</th>
            <th className="border border-slate-400 px-1 py-1" rowSpan={2}>Produto</th>
            <th className="border border-slate-400 px-1 py-1 w-28" rowSpan={2}>Pedido</th>
            <th className="border border-slate-400 px-1 py-1 bg-yellow-50" colSpan={2}>Altura dos fardos</th>
            <th className="border border-slate-400 px-1 py-1 w-24" rowSpan={2}>Cliente</th>
            <th className="border border-slate-400 px-1 py-1 bg-amber-50" colSpan={2}>Legibilidade Carimbo</th>
            <th className="border border-slate-400 px-1 py-1 bg-green-50 text-[9px]" colSpan={5}>Tipo Certificação</th>
            <th className="border border-slate-400 px-1 py-1 bg-blue-50" colSpan={2}>Pintura das Caixas</th>
          </tr>
          <tr className="bg-slate-50 text-[10px]">
            <th className="border border-slate-400 px-1 py-0.5 bg-yellow-50 w-20">Fardo 1</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-yellow-50 w-20">Fardo 2</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-amber-50">Boa</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-amber-50">Ruim</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-green-50 w-10">CE4</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-green-50 w-10">CE2+</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-green-50 w-10">FSC</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-green-50 w-10">UKCA</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-green-50 w-12">PS1-22</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-blue-50">Boa</th>
            <th className="border border-slate-400 px-1 py-0.5 bg-blue-50">Ruim</th>
          </tr>
        </thead>
        <tbody>
          {groups.map((group) => {
            const { pairFirstIdx, pairTotalRows, pairRowHeight } = group;
            let pairFirstRendered = false;

            return group.slots.map((slot, slotIdx) => {
              const slotTotalRows = slot.rows.length;
              const slotFirstIdx = slot.rows[0].idx;

              return slot.maqBlocks.map((maqBlock, maqIdx) => {
                const isSel = rows[maqBlock.firstIdx]?.selecionado;
                const isSlotFirst = maqIdx === 0;

                return maqBlock.rows.map(({ idx, row }, rowIdx) => {
                  const isAbsSlotFirst = isSlotFirst && rowIdx === 0;
                  const isPairFirst = !pairFirstRendered && isAbsSlotFirst && slotIdx === 0;
                  if (isPairFirst) pairFirstRendered = true;
                  const isMaqFirst = rowIdx === 0;

                  return (
                    <tr key={idx} className="hover:bg-slate-50/50" style={{ minHeight: slotTotalRows === 1 ? '48px' : undefined }}>
                      {/* Hora — spans all rows in this slot */}
                      {isAbsSlotFirst && (
                        <td rowSpan={slotTotalRows}
                          className="border border-slate-400 text-center font-semibold bg-slate-50 align-middle text-xs w-14">
                          {slot.hora}
                        </td>
                      )}

                      {/* Máquina */}
                      {isMaqFirst && (
                        <td rowSpan={maqBlock.rows.length}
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

                      {/* Produto — spans all rows of this slot */}
                      {isAbsSlotFirst && (
                        <td rowSpan={slotTotalRows} className="border border-slate-400 p-0 align-top">
                          <textarea value={rows[slotFirstIdx]?.produto ?? ''}
                            onChange={e => update(slotFirstIdx, 'produto', e.target.value)}
                            readOnly={readOnly}
                            className="w-full text-xs border-0 rounded-none text-center p-1 resize-none focus:ring-1 focus:ring-blue-400 bg-transparent"
                            style={{ minHeight: '48px', height: `${Math.max(slotTotalRows, 2) * 24}px` }} />
                        </td>
                      )}

                      {/* Pedido — spans all rows of this slot */}
                      {isAbsSlotFirst && (
                        <td rowSpan={slotTotalRows} className="border border-slate-400 p-0 align-top">
                          <textarea value={rows[slotFirstIdx]?.pedido ?? ''}
                            onChange={e => update(slotFirstIdx, 'pedido', e.target.value)}
                            readOnly={readOnly}
                            className="w-full text-xs border-0 rounded-none text-center p-1 resize-none focus:ring-1 focus:ring-blue-400 bg-transparent"
                            style={{ minHeight: '48px', height: `${Math.max(slotTotalRows, 2) * 24}px` }} />
                        </td>
                      )}

                      {/* Individual per row */}
                      <td className="border border-slate-400 p-0 bg-yellow-50/30">
                        {inp(idx, 'altura_fardos')}
                        <div className="border-t border-slate-300" />
                        {inp(idx, 'altura_fardos_b')}
                      </td>
                      <td className="border border-slate-400 p-0 bg-yellow-50/30">
                        {inp(idx, 'altura_fardos2')}
                        <div className="border-t border-slate-300" />
                        {inp(idx, 'altura_fardos2_b')}
                      </td>
                      <td className="border border-slate-400 p-0">{inp(idx, 'cliente')}</td>
                      <td className="border border-slate-400 p-0 bg-amber-50/30">
                        {inp(idx, 'carimbo_boa')}
                        <div className="border-t border-slate-300" />
                        {inp(idx, 'carimbo_boa_b')}
                      </td>
                      <td className="border border-slate-400 p-0 bg-amber-50/30">
                        {inp(idx, 'carimbo_ruim')}
                        <div className="border-t border-slate-300" />
                        {inp(idx, 'carimbo_ruim_b')}
                      </td>

                      {['cert_ce4','cert_ce2','cert_fsc','cert_ukca','cert_ps122'].map(field => (
                        <td key={field}
                          className={`border border-slate-400 text-center align-middle bg-green-50/30 cursor-pointer select-none
                            ${rows[idx]?.[field] ? 'bg-green-200' : ''}`}
                          onClick={() => toggle(idx, field)}>
                          <span className={`font-mono text-[11px] ${rows[idx]?.[field] ? 'text-green-800 font-bold' : 'text-slate-400'}`}>
                            {rows[idx]?.[field] ? '(X)' : '( )'}
                          </span>
                        </td>
                      ))}

                      <td className="border border-slate-400 p-0 bg-blue-50/30">
                        {inp(idx, 'pintura_boa')}
                        <div className="border-t border-slate-300" />
                        {inp(idx, 'pintura_boa_b')}
                      </td>
                      <td className="border border-slate-400 p-0 bg-blue-50/30">
                        {inp(idx, 'pintura_ruim')}
                        <div className="border-t border-slate-300" />
                        {inp(idx, 'pintura_ruim_b')}
                      </td>
                    </tr>
                  );
                });
              });
            });
          })}
        </tbody>
      </table>
    </div>
  );
}