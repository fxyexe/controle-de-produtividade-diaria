import React from 'react';
import { Input } from "@/components/ui/input";

const LINHAS_PADRAO = [
  { hora: '07:30' }, { hora: '09:30' }, { hora: '11:30' },
  { hora: '13:30' }, { hora: '14:30' }, { hora: '15:30' }, { hora: '16:30' },
];

function initRegistros() {
  return LINHAS_PADRAO.map(l => ({
    ...l, produto: '', pedido: '', n_prensa: '',
    temp_prensa: '', medida1: '', medida2: '', medida3: '',
    medida4: '', medida5: '', medida6: '',
    temp_pratos: '', aperto: '', tempo_permanencia: '',
  }));
}

export default function FolhaPrensasV2({ registros, onChange, readOnly = false }) {
  const rows = (registros && registros.length > 0) ? registros : initRegistros();

  const update = (idx, field, val) => {
    const updated = rows.map((r, i) => i === idx ? { ...r, [field]: val } : r);
    onChange(updated);
  };

  const inp = (idx, field) => (
    <Input
      value={rows[idx]?.[field] ?? ''}
      onChange={e => update(idx, field, e.target.value)}
      readOnly={readOnly}
      className="w-full h-6 text-xs border-0 rounded-none text-center p-0 focus:ring-1 focus:ring-blue-400"
    />
  );

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-400 px-2 py-1 w-14">Horas</th>
            <th className="border border-slate-400 px-2 py-1">Produto</th>
            <th className="border border-slate-400 px-2 py-1 w-24">Pedido</th>
            <th className="border border-slate-400 px-2 py-1 w-16">Nº Prensa</th>
            <th className="border border-slate-400 px-2 py-1 w-20">Temp. Prensa</th>
            <th className="border border-slate-400 px-2 py-1 w-16">Med. 1</th>
            <th className="border border-slate-400 px-2 py-1 w-16">Med. 2</th>
            <th className="border border-slate-400 px-2 py-1 w-16">Med. 3</th>
            <th className="border border-slate-400 px-2 py-1 w-16">Med. 4</th>
            <th className="border border-slate-400 px-2 py-1 w-16">Med. 5</th>
            <th className="border border-slate-400 px-2 py-1 w-16">Med. 6</th>
            <th className="border border-slate-400 px-2 py-1 w-20">Temp. Pratos</th>
            <th className="border border-slate-400 px-2 py-1 w-16">Aperto</th>
            <th className="border border-slate-400 px-2 py-1 w-20">T. Perm.</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
              <td className="border border-slate-400 text-center font-medium py-0.5">{row.hora}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'produto')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'pedido')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'n_prensa')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'temp_prensa')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'medida1')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'medida2')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'medida3')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'medida4')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'medida5')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'medida6')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'temp_pratos')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'aperto')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'tempo_permanencia')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}