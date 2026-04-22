import React from 'react';
import { Input } from "@/components/ui/input";

const LINHAS_DIA = [
  { hora: '07:30', maquina: 'Lix.1' }, { hora: '07:40', maquina: 'Lix.2' }, { hora: '07:40', maquina: 'CAL' },
  { hora: '09:30', maquina: 'Lix.1' }, { hora: '09:40', maquina: 'Lix.2' }, { hora: '09:40', maquina: 'CAL' },
  { hora: '11:30', maquina: 'Lix.1' }, { hora: '11:40', maquina: 'Lix.2' }, { hora: '11:40', maquina: 'CAL' },
  { hora: '13:30', maquina: 'Lix.1' }, { hora: '13:40', maquina: 'Lix.2' }, { hora: '13:40', maquina: 'CAL' },
  { hora: '14:30', maquina: 'Lix.1' }, { hora: '14:40', maquina: 'Lix.2' }, { hora: '14:40', maquina: 'CAL' },
  { hora: '15:30', maquina: 'Lix.1' }, { hora: '15:40', maquina: 'Lix.2' }, { hora: '15:40', maquina: 'CAL' },
  { hora: '16:30', maquina: 'Lix.1' }, { hora: '16:40', maquina: 'Lix.2' }, { hora: '16:40', maquina: 'CAL' },
];

const LINHAS_NOITE = [
  { hora: '17:30', maquina: 'Lix.1' }, { hora: '17:40', maquina: 'Lix.2' }, { hora: '17:40', maquina: 'CAL' },
  { hora: '19:30', maquina: 'Lix.1' }, { hora: '19:35', maquina: 'Lix.2' }, { hora: '19:35', maquina: 'CAL' },
  { hora: '20:30', maquina: 'Lix.1' }, { hora: '20:35', maquina: 'Lix.2' }, { hora: '20:35', maquina: 'CAL' },
  { hora: '21:30', maquina: 'Lix.1' }, { hora: '21:35', maquina: 'Lix.2' }, { hora: '21:35', maquina: 'CAL' },
  { hora: '23:30', maquina: 'Lix.1' }, { hora: '23:35', maquina: 'Lix.2' }, { hora: '23:35', maquina: 'CAL' },
  { hora: '00:30', maquina: 'Lix.1' }, { hora: '00:35', maquina: 'Lix.2' }, { hora: '00:35', maquina: 'CAL' },
  { hora: '01:30', maquina: 'Lix.1' }, { hora: '01:35', maquina: 'Lix.2' }, { hora: '01:35', maquina: 'CAL' },
  { hora: '02:05', maquina: 'Lix.1' }, { hora: '02:10', maquina: 'Lix.2' }, { hora: '02:10', maquina: 'CAL' },
];

function initRegistros(turno) {
  const linhas = turno === 'noite' ? LINHAS_NOITE : LINHAS_DIA;
  return linhas.map(l => ({
    ...l, produto: '', pedido: '',
    esp1: '', esp2: '', esp3: '', esp4: '', esp5: '', umidade: '',
  }));
}

export default function FolhaLixadeiraV2({ registros, onChange, readOnly = false, turno = 'dia', celulasEditadas = [], onCelulaEditada }) {
  const rows = (registros && registros.length > 0) ? registros : initRegistros(turno);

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
        size={Math.max(8, val.length + 1)}
        className={`h-6 text-xs border-0 rounded-none text-center p-0 focus:outline-none focus:ring-1 focus:ring-blue-400 w-full ${bgClass}`}
      />
    );
    return (
      <Input
        value={val}
        onChange={e => update(idx, field, e.target.value)}
        readOnly={readOnly}
        className={`w-full h-6 text-xs border-0 rounded-none text-center p-0 focus:ring-1 focus:ring-blue-400 ${bgClass}`}
      />
    );
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-400 px-2 py-1 w-14">Horas</th>
            <th className="border border-slate-400 px-2 py-1 w-16">Máquina</th>
            <th className="border border-slate-400 px-2 py-1 min-w-[80px]">Produto</th>
            <th className="border border-slate-400 px-2 py-1 min-w-[80px]">Pedido</th>
            <th className="border border-slate-400 px-2 py-1 w-16">Esp. 1</th>
            <th className="border border-slate-400 px-2 py-1 w-16">Esp. 2</th>
            <th className="border border-slate-400 px-2 py-1 w-16">Esp. 3</th>
            <th className="border border-slate-400 px-2 py-1 w-16">Esp. 4</th>
            <th className="border border-slate-400 px-2 py-1 w-16">Esp. 5</th>
            <th className="border border-slate-400 px-2 py-1 w-20">Umidade %</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
              <td className="border border-slate-400 text-center font-medium py-0.5">{row.hora}</td>
              <td className="border border-slate-400 text-center py-0.5 font-medium">{row.maquina}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'produto', true)}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'pedido', true)}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'esp1')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'esp2')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'esp3')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'esp4')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'esp5')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'umidade')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}