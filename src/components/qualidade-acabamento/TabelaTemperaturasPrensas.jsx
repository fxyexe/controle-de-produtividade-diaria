import React from 'react';
import { Input } from "@/components/ui/input";

const NUM_PRENSAS = 9;

export function buildDefaultTempsPrensas() {
  return Array.from({ length: NUM_PRENSAS }, (_, i) => ({
    n_prensa: i + 1,
    temp_prensa: '',
    tempo_permanencia: '',
  }));
}

export default function TabelaTemperaturasPrensas({ registrosTemperaturas, onChange, readOnly = false, celulasEditadas = [], onCelulaEditada }) {
  const rows = (!registrosTemperaturas || registrosTemperaturas.length === 0)
    ? buildDefaultTempsPrensas()
    : registrosTemperaturas;

  const update = (idx, field, val) => {
    onChange(rows.map((r, i) => i === idx ? { ...r, [field]: val } : r));
    if (onCelulaEditada) onCelulaEditada(`prensaTemp:${idx}:${field}`);
  };

  const inp = (idx, field) => {
    const val = rows[idx]?.[field] ?? '';
    const editada = celulasEditadas.includes(`prensaTemp:${idx}:${field}`);
    return (
      <Input
        value={val}
        onChange={e => update(idx, field, e.target.value)}
        readOnly={readOnly}
        inputMode="decimal"
        className={`w-full h-7 text-xs border-0 rounded-none text-center p-0 focus:ring-1 focus:ring-blue-400 ${editada ? 'bg-yellow-200' : 'bg-transparent'}`}
      />
    );
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full table-fixed border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-400 px-1 py-1 text-left w-[22%]">Informação</th>
            {rows.map(r => (
              <th key={r.n_prensa} className="border border-slate-400 px-1 py-1 text-center w-auto">
                Prensa {String(r.n_prensa).padStart(2, '0')}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="border border-slate-400 px-1 py-1 font-medium bg-slate-50 text-center">Temp. Prensa (°C)</td>
            {rows.map((r, i) => (
              <td key={r.n_prensa} className="border border-slate-400 p-0">{inp(i, 'temp_prensa')}</td>
            ))}
          </tr>
          <tr>
            <td className="border border-slate-400 px-1 py-1 font-medium bg-slate-50 text-center">Tempo de Permanência (min)</td>
            {rows.map((r, i) => (
              <td key={r.n_prensa} className="border border-slate-400 p-0">{inp(i, 'tempo_permanencia')}</td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}