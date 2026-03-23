import React from 'react';
import { Input } from "@/components/ui/input";

// Each time slot: Lix.1 row (3 cals) then Lix.2 row (3 cals) + CAL row (3 cals)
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

function initRegistros() {
  const rows = [];
  SLOTS.forEach(slot => {
    slot.maquinas.forEach(maq => {
      CALIBRES.forEach(cal => {
        rows.push({ hora: slot.hora, maquina: maq, calibre: cal, produto: '', pedido: '', esp1: '', esp2: '', esp3: '', esp4: '', esp5: '', umidade: '' });
      });
    });
  });
  return rows;
}

export default function FolhaLixadeira({ registros = [], onChange, readOnly = false }) {
  const rows = registros.length ? registros : initRegistros();

  const update = (idx, field, val) => {
    const updated = rows.map((r, i) => i === idx ? { ...r, [field]: val } : r);
    onChange(updated);
  };

  const inp = (idx, field) => (
    <Input value={rows[idx]?.[field] ?? ''} onChange={e => update(idx, field, e.target.value)}
      readOnly={readOnly} className="w-full h-6 text-xs border-0 rounded-none text-center p-0 focus:ring-1 focus:ring-blue-400" />
  );

  // Group rows for rowspan rendering
  const grouped = [];
  let i = 0;
  while (i < rows.length) {
    const hora = rows[i].hora;
    const maq = rows[i].maquina;
    const block = [];
    while (i < rows.length && rows[i].hora === hora && rows[i].maquina === maq) {
      block.push({ idx: i, row: rows[i] });
      i++;
    }
    grouped.push({ hora, maq, block });
  }

  // Further group by hora
  const byHora = [];
  grouped.forEach(g => {
    const last = byHora[byHora.length - 1];
    if (last && last.hora === g.hora) {
      last.maquinas.push(g);
    } else {
      byHora.push({ hora: g.hora, maquinas: [g] });
    }
  });

  return (
    <div className="overflow-x-auto">
      {/* Reference tables */}
      <div className="flex gap-6 mb-4 flex-wrap">
        <table className="border-collapse text-xs">
          <thead>
            <tr><th colSpan={3} className="border border-slate-400 px-3 py-1 bg-slate-100 text-center">Especificações espessura PS1-22</th></tr>
            <tr className="bg-slate-50">
              <th className="border border-slate-400 px-2 py-0.5">Espessura Nominal</th>
              <th colSpan={2} className="border border-slate-400 px-2 py-0.5">Tolerância</th>
            </tr>
            <tr className="bg-slate-50">
              <th className="border border-slate-400 px-2 py-0.5">mm / Pol</th>
              <th className="border border-slate-400 px-2 py-0.5">Mín.</th>
              <th className="border border-slate-400 px-2 py-0.5">Máx.</th>
            </tr>
          </thead>
          <tbody>
            {[['12','15/32','11,2','12,7'],['15','19/32','14,3','15,9'],['18','23/32','17,5','19']].map(r => (
              <tr key={r[0]}>
                <td className="border border-slate-400 px-2 py-0.5 text-center">{r[0]} / {r[1]}</td>
                <td className="border border-slate-400 px-2 py-0.5 text-center">{r[2]}</td>
                <td className="border border-slate-400 px-2 py-0.5 text-center">{r[3]}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <table className="border-collapse text-xs">
          <thead>
            <tr><th colSpan={2} className="border border-slate-400 px-3 py-1 bg-slate-100 text-center">Especificações espessura CE4</th></tr>
          </thead>
          <tbody>
            <tr><td colSpan={2} className="border border-slate-400 px-3 py-1 text-center font-semibold">± 0,7mm</td></tr>
          </tbody>
        </table>

        <table className="border-collapse text-xs">
          <thead>
            <tr>
              <th className="border border-slate-400 px-2 py-0.5 bg-slate-100 text-center">Espessura do painel (EN 315)</th>
              <th colSpan={2} className="border border-slate-400 px-2 py-0.5 bg-slate-100 text-center">Tolerância (mm)</th>
            </tr>
            <tr className="bg-slate-50">
              <th className="border border-slate-400 px-2 py-0.5">CE2+</th>
              <th className="border border-slate-400 px-2 py-0.5">Mín.</th>
              <th className="border border-slate-400 px-2 py-0.5">Máx.</th>
            </tr>
          </thead>
          <tbody>
            {[['9','8,33','9,47'],['12','11,24','12,56'],['15','14,15','15,65'],['18','17,06','18,74'],['20','19','20,8'],['21','19,97','21,83'],['22','20,94','22,86'],['24','22,88','24,92'],['27','25,25','27,81'],['30','28,1','30,9']].map(r => (
              <tr key={r[0]}>
                <td className="border border-slate-400 px-2 py-0.5 text-center">{r[0]}</td>
                <td className="border border-slate-400 px-2 py-0.5 text-center">{r[1]}</td>
                <td className="border border-slate-400 px-2 py-0.5 text-center">{r[2]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Main table */}
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-400 px-2 py-1 w-14">Horas</th>
            <th className="border border-slate-400 px-1 py-1 w-16">Máq.</th>
            <th className="border border-slate-400 px-1 py-1 w-10">CH</th>
            <th className="border border-slate-400 px-2 py-1">Produto</th>
            <th className="border border-slate-400 px-2 py-1 w-20">Pedido</th>
            <th className="border border-slate-400 px-1 py-1 w-12">Esp.1</th>
            <th className="border border-slate-400 px-1 py-1 w-12">Esp.2</th>
            <th className="border border-slate-400 px-1 py-1 w-12">Esp.3</th>
            <th className="border border-slate-400 px-1 py-1 w-12">Esp.4</th>
            <th className="border border-slate-400 px-1 py-1 w-12">Esp.5</th>
            <th className="border border-slate-400 px-1 py-1 w-16">Umidade</th>
          </tr>
        </thead>
        <tbody>
          {byHora.map((horaBlock) =>
            horaBlock.maquinas.map((maqBlock, maqIdx) =>
              maqBlock.block.map(({ idx, row }, calIdx) => (
                <tr key={idx} className="hover:bg-blue-50/30">
                  {maqIdx === 0 && calIdx === 0 && (
                    <td rowSpan={horaBlock.maquinas.reduce((acc, m) => acc + m.block.length, 0)}
                      className="border border-slate-400 text-center font-semibold bg-slate-50 align-middle">
                      {row.hora}
                    </td>
                  )}
                  {calIdx === 0 && (
                    <td rowSpan={3} className="border border-slate-400 text-center text-[10px] font-medium align-middle bg-slate-50/50">
                      {row.maquina}
                    </td>
                  )}
                  {calIdx === 0 && (
                    <td rowSpan={3} className="border border-slate-400 p-0" style={{width:'10px'}}>
                      <div className="flex flex-col">
                        {CALIBRES.map(c => (
                          <div key={c} className="border-b border-slate-200 last:border-0 text-[10px] text-center py-1">{c}</div>
                        ))}
                      </div>
                    </td>
                  )}
                  {calIdx === 0 && (
                    <td rowSpan={3} className="border border-slate-400 p-0">{inp(idx, 'produto')}</td>
                  )}
                  {calIdx === 0 && (
                    <td rowSpan={3} className="border border-slate-400 p-0">{inp(idx, 'pedido')}</td>
                  )}
                  <td className="border border-slate-400 p-0">{inp(idx, 'esp1')}</td>
                  <td className="border border-slate-400 p-0">{inp(idx, 'esp2')}</td>
                  <td className="border border-slate-400 p-0">{inp(idx, 'esp3')}</td>
                  <td className="border border-slate-400 p-0">{inp(idx, 'esp4')}</td>
                  <td className="border border-slate-400 p-0">{inp(idx, 'esp5')}</td>
                  {calIdx === 0 && (
                    <td rowSpan={3} className="border border-slate-400 p-0">{inp(idx, 'umidade')}</td>
                  )}
                </tr>
              ))
            )
          )}
        </tbody>
      </table>
    </div>
  );
}