import React from 'react';
import { Input } from "@/components/ui/input";

const LINHAS_PADRAO = [
  { hora: '07:30', maquina: 'Lix.1' }, { hora: '07:40', maquina: 'Lix.2' },
  { hora: '09:30', maquina: 'Lix.1' }, { hora: '09:40', maquina: 'Lix.2' },
  { hora: '11:30', maquina: 'Lix.1' }, { hora: '11:40', maquina: 'Lix.2' },
  { hora: '13:30', maquina: 'Lix.1' }, { hora: '13:40', maquina: 'Lix.2' },
  { hora: '14:30', maquina: 'Lix.1' }, { hora: '14:40', maquina: 'Lix.2' },
  { hora: '15:30', maquina: 'Lix.1' }, { hora: '15:40', maquina: 'Lix.2' },
  { hora: '16:30', maquina: 'Lix.1' }, { hora: '16:40', maquina: 'Lix.2' },
];

function initRegistros() {
  return LINHAS_PADRAO.map(l => ({
    ...l, calibre: '', produto: '', pedido: '',
    esp1: '', esp2: '', esp3: '', esp4: '', esp5: '', umidade: '',
  }));
}

export default function FolhaLixadeiraV2({ registros, onChange, readOnly = false }) {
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
            <th className="border border-slate-400 px-2 py-1 w-16">Máquina</th>
            <th className="border border-slate-400 px-2 py-1 w-20">Calibre</th>
            <th className="border border-slate-400 px-2 py-1">Produto</th>
            <th className="border border-slate-400 px-2 py-1 w-24">Pedido</th>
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
              <td className="border border-slate-400 p-0">{inp(idx, 'calibre')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'produto')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'pedido')}</td>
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