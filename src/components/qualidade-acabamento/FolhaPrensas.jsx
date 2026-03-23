import React from 'react';
import { Input } from "@/components/ui/input";

const HORARIOS = ['07:30', '10:00', '13:30', '15:30'];
const N_PRENSAS = 9;

function initRegistros() {
  const rows = [];
  HORARIOS.forEach(hora => {
    for (let n = 1; n <= N_PRENSAS; n++) {
      rows.push({ hora, produto: '', pedido: '', n_prensa: n, temp_prensa: '', medida1: '', medida2: '', medida3: '', medida4: '', medida5: '', medida6: '', temp_pratos: '', aperto: '', tempo_permanencia: '' });
    }
  });
  return rows;
}

export default function FolhaPrensas({ registros = [], onChange, readOnly = false }) {
  const rows = registros.length ? registros : initRegistros();

  const update = (idx, field, val) => {
    const updated = rows.map((r, i) => i === idx ? { ...r, [field]: val } : r);
    onChange(updated);
  };

  const inp = (idx, field, type = 'number') => (
    <Input value={rows[idx]?.[field] ?? ''} onChange={e => update(idx, field, e.target.value)}
      type={type} readOnly={readOnly}
      className="w-full h-6 text-xs border-0 rounded-none text-center p-0 focus:ring-1 focus:ring-blue-400" />
  );

  // Group by hora
  const grouped = HORARIOS.map(hora => ({
    hora,
    rows: rows.map((r, idx) => ({ ...r, idx })).filter(r => r.hora === hora)
  }));

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-400 px-1 py-1.5 w-14">Horas</th>
            <th className="border border-slate-400 px-1 py-1.5">Produto</th>
            <th className="border border-slate-400 px-1 py-1.5 w-20">Pedido</th>
            <th className="border border-slate-400 px-1 py-1.5 w-12">Nº Prensa</th>
            <th className="border border-slate-400 px-1 py-1.5 w-16 bg-orange-50">Temp. Prensa (°C)</th>
            <th className="border border-slate-400 px-1 py-1.5 w-12 bg-blue-50">Med. 1</th>
            <th className="border border-slate-400 px-1 py-1.5 w-12 bg-blue-50">Med. 2</th>
            <th className="border border-slate-400 px-1 py-1.5 w-12 bg-blue-50">Med. 3</th>
            <th className="border border-slate-400 px-1 py-1.5 w-12 bg-blue-50">Med. 4</th>
            <th className="border border-slate-400 px-1 py-1.5 w-12 bg-blue-50">Med. 5</th>
            <th className="border border-slate-400 px-1 py-1.5 w-12 bg-blue-50">Med. 6</th>
            <th className="border border-slate-400 px-1 py-1.5 w-16 bg-orange-50">Temp. Pratos (°C)</th>
            <th className="border border-slate-400 px-1 py-1.5 w-14 bg-amber-50">Aperto</th>
            <th className="border border-slate-400 px-1 py-1.5 w-16 bg-green-50">Perm. (Min)</th>
          </tr>
          <tr className="bg-slate-50 text-[10px]">
            <th className="border border-slate-400" colSpan={4}></th>
            <th className="border border-slate-400 bg-orange-50"></th>
            <th className="border border-slate-400 bg-blue-50 text-center" colSpan={6}>Temp. (°C) Pratos - Medidas</th>
            <th className="border border-slate-400 bg-orange-50"></th>
            <th className="border border-slate-400 bg-amber-50"></th>
            <th className="border border-slate-400 bg-green-50">Permanência</th>
          </tr>
        </thead>
        <tbody>
          {grouped.map(({ hora, rows: hRows }) =>
            hRows.map((row, rIdx) => (
              <tr key={row.idx} className={rIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                {rIdx === 0 && (
                  <td rowSpan={hRows.length} className="border border-slate-400 text-center font-semibold bg-slate-50 align-middle">
                    {hora}
                  </td>
                )}
                {rIdx === 0 ? (
                  <td rowSpan={hRows.length} className="border border-slate-400 p-0">{inp(row.idx, 'produto', 'text')}</td>
                ) : null}
                {rIdx === 0 ? (
                  <td rowSpan={hRows.length} className="border border-slate-400 p-0">{inp(row.idx, 'pedido', 'text')}</td>
                ) : null}
                <td className="border border-slate-400 text-center font-medium text-slate-600">{row.n_prensa}</td>
                <td className="border border-slate-400 p-0 bg-orange-50/30">{inp(row.idx, 'temp_prensa')}</td>
                <td className="border border-slate-400 p-0 bg-blue-50/30">{inp(row.idx, 'medida1')}</td>
                <td className="border border-slate-400 p-0 bg-blue-50/30">{inp(row.idx, 'medida2')}</td>
                <td className="border border-slate-400 p-0 bg-blue-50/30">{inp(row.idx, 'medida3')}</td>
                <td className="border border-slate-400 p-0 bg-blue-50/30">{inp(row.idx, 'medida4')}</td>
                <td className="border border-slate-400 p-0 bg-blue-50/30">{inp(row.idx, 'medida5')}</td>
                <td className="border border-slate-400 p-0 bg-blue-50/30">{inp(row.idx, 'medida6')}</td>
                {rIdx === 0 ? (
                  <td rowSpan={hRows.length} className="border border-slate-400 p-0 bg-orange-50/30">{inp(row.idx, 'temp_pratos')}</td>
                ) : null}
                {rIdx === 0 ? (
                  <td rowSpan={hRows.length} className="border border-slate-400 p-0 bg-amber-50/30">{inp(row.idx, 'aperto', 'text')}</td>
                ) : null}
                {rIdx === 0 ? (
                  <td rowSpan={hRows.length} className="border border-slate-400 p-0 bg-green-50/30">{inp(row.idx, 'tempo_permanencia')}</td>
                ) : null}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}