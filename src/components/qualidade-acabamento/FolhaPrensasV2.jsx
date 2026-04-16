import React from 'react';
import { Input } from "@/components/ui/input";

const HORAS = ['07:30', '10:00', '13:30', '15:30'];
const NUM_PRENSAS = 9;

function initRegistros() {
  const rows = [];
  HORAS.forEach(hora => {
    for (let p = 1; p <= NUM_PRENSAS; p++) {
      rows.push({
        hora,
        n_prensa: String(p),
        produto: '', pedido: '',
        temp_prensa: '', medida1: '', medida2: '', medida3: '',
        medida4: '', medida5: '', medida6: '',
        temp_pratos: '', aperto: '', tempo_permanencia: '',
      });
    }
  });
  return rows;
}

export default function FolhaPrensasV2({ registros, onChange, readOnly = false }) {
  const rows = (registros && registros.length > 0) ? registros : initRegistros();

  const update = (idx, field, val) => {
    const updated = rows.map((r, i) => i === idx ? { ...r, [field]: val } : r);
    onChange(updated);
  };

  const inp = (idx, field, w = 'w-full') => (
    <Input
      value={rows[idx]?.[field] ?? ''}
      onChange={e => update(idx, field, e.target.value)}
      readOnly={readOnly}
      className={`${w} h-6 text-xs border-0 rounded-none text-center p-0 focus:ring-1 focus:ring-blue-400`}
    />
  );

  // Agrupa linhas por hora
  const gruposPorHora = HORAS.map(hora => ({
    hora,
    indices: rows.reduce((acc, r, i) => { if (r.hora === hora) acc.push(i); return acc; }, [])
  }));

  // Se registros customizados não batem com o padrão, renderiza simples
  const isCustom = registros && registros.length > 0 && 
    !HORAS.every(h => rows.filter(r => r.hora === h).length > 0);

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-400 px-1 py-1 w-14 text-center">Horas</th>
            <th className="border border-slate-400 px-1 py-1 text-center">Produto</th>
            <th className="border border-slate-400 px-1 py-1 w-20 text-center">Pedido</th>
            <th className="border border-slate-400 px-1 py-1 w-12 text-center">Nº Prensa</th>
            <th className="border border-slate-400 px-1 py-1 w-16 text-center">Temp. (°C) Prensa</th>
            <th className="border border-slate-400 px-1 py-1 w-14 text-center">Medida 1</th>
            <th className="border border-slate-400 px-1 py-1 w-14 text-center">Medida 2</th>
            <th className="border border-slate-400 px-1 py-1 w-14 text-center">Medida 3</th>
            <th className="border border-slate-400 px-1 py-1 w-16 text-center">Temp. (°C) Pratos</th>
            <th className="border border-slate-400 px-1 py-1 w-14 text-center">Medida 4</th>
            <th className="border border-slate-400 px-1 py-1 w-14 text-center">Medida 5</th>
            <th className="border border-slate-400 px-1 py-1 w-14 text-center">Medida 6</th>
            <th className="border border-slate-400 px-1 py-1 w-14 text-center">Aperto</th>
            <th className="border border-slate-400 px-1 py-1 w-16 text-center">Tempo de Permanência (Min)</th>
          </tr>
        </thead>
        <tbody>
          {gruposPorHora.map(({ hora, indices }) => {
            if (indices.length === 0) return null;
            return indices.map((rowIdx, i) => {
              const row = rows[rowIdx];
              const isFirst = i === 0;
              const rowBg = rowIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40';
              return (
                <tr key={rowIdx} className={rowBg}>
                  {isFirst && (
                    <td
                      className="border border-slate-400 text-center font-bold text-xs bg-slate-50"
                      rowSpan={indices.length}
                    >
                      {hora}
                    </td>
                  )}
                  {isFirst && (
                    <td className="border border-slate-400 p-0" rowSpan={indices.length}>
                      {inp(rowIdx, 'produto')}
                    </td>
                  )}
                  {isFirst && (
                    <td className="border border-slate-400 p-0" rowSpan={indices.length}>
                      {inp(rowIdx, 'pedido')}
                    </td>
                  )}
                  <td className="border border-slate-400 text-center font-medium py-0.5 text-xs bg-slate-50/60">
                    {row.n_prensa}
                  </td>
                  <td className="border border-slate-400 p-0">{inp(rowIdx, 'temp_prensa')}</td>
                  <td className="border border-slate-400 p-0">{inp(rowIdx, 'medida1')}</td>
                  <td className="border border-slate-400 p-0">{inp(rowIdx, 'medida2')}</td>
                  <td className="border border-slate-400 p-0">{inp(rowIdx, 'medida3')}</td>
                  <td className="border border-slate-400 p-0">{inp(rowIdx, 'temp_pratos')}</td>
                  <td className="border border-slate-400 p-0">{inp(rowIdx, 'medida4')}</td>
                  <td className="border border-slate-400 p-0">{inp(rowIdx, 'medida5')}</td>
                  <td className="border border-slate-400 p-0">{inp(rowIdx, 'medida6')}</td>
                  {isFirst && (
                    <td className="border border-slate-400 p-0" rowSpan={indices.length}>
                      {inp(rowIdx, 'aperto')}
                    </td>
                  )}
                  {isFirst && (
                    <td className="border border-slate-400 p-0" rowSpan={indices.length}>
                      {inp(rowIdx, 'tempo_permanencia')}
                    </td>
                  )}
                </tr>
              );
            });
          })}
        </tbody>
      </table>
    </div>
  );
}