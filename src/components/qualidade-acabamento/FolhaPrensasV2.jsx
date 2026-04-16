import React from 'react';
import { Input } from "@/components/ui/input";

const HORAS = ['07:30', '10:00', '13:30', '15:30'];
const NUM_PRENSAS = 9;

function buildDefaultRows() {
  const rows = [];
  HORAS.forEach(hora => {
    for (let p = 1; p <= NUM_PRENSAS; p++) {
      rows.push({
        hora,
        n_prensa: String(p).padStart(2, '0'),
        produto: '', pedido: '',
        temp_prensa: '', medida1: '', medida2: '', medida3: '',
        temp_pratos: '', medida4: '', medida5: '', medida6: '',
        aperto: '', tempo_permanencia: '',
      });
    }
  });
  return rows; // 36 linhas
}

export default function FolhaPrensasV2({ registros, onChange, readOnly = false }) {
  // Sempre trabalha com 36 linhas (4 horas × 9 prensas)
  const rows = (!registros || registros.length === 0)
    ? buildDefaultRows()
    : buildDefaultRows().map((def, i) => registros[i] ? { ...def, ...registros[i] } : def);

  const update = (idx, field, val) => {
    onChange(rows.map((r, i) => i === idx ? { ...r, [field]: val } : r));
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
          {HORAS.map((hora, horaIdx) => {
            const base = horaIdx * NUM_PRENSAS; // índice inicial desta hora no array
            return Array.from({ length: NUM_PRENSAS }, (_, p) => {
              const idx = base + p;
              const isFirst = p === 0;
              return (
                <tr key={idx} className={p % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                  {isFirst && (
                    <td className="border border-slate-400 text-center font-bold text-xs bg-slate-100" rowSpan={NUM_PRENSAS}>
                      {hora}
                    </td>
                  )}
                  {isFirst && (
                    <td className="border border-slate-400 p-0" rowSpan={NUM_PRENSAS}>
                      {inp(base, 'produto')}
                    </td>
                  )}
                  {isFirst && (
                    <td className="border border-slate-400 p-0" rowSpan={NUM_PRENSAS}>
                      {inp(base, 'pedido')}
                    </td>
                  )}
                  <td className="border border-slate-400 text-center font-medium py-0.5 text-xs bg-slate-50">
                    {String(p + 1).padStart(2, '0')}
                  </td>
                  <td className="border border-slate-400 p-0">{inp(idx, 'temp_prensa')}</td>
                  <td className="border border-slate-400 p-0">{inp(idx, 'medida1')}</td>
                  <td className="border border-slate-400 p-0">{inp(idx, 'medida2')}</td>
                  <td className="border border-slate-400 p-0">{inp(idx, 'medida3')}</td>
                  <td className="border border-slate-400 p-0">{inp(idx, 'temp_pratos')}</td>
                  <td className="border border-slate-400 p-0">{inp(idx, 'medida4')}</td>
                  <td className="border border-slate-400 p-0">{inp(idx, 'medida5')}</td>
                  <td className="border border-slate-400 p-0">{inp(idx, 'medida6')}</td>
                  {isFirst && (
                    <td className="border border-slate-400 p-0" rowSpan={NUM_PRENSAS}>
                      {inp(base, 'aperto')}
                    </td>
                  )}
                  {isFirst && (
                    <td className="border border-slate-400 p-0" rowSpan={NUM_PRENSAS}>
                      {inp(base, 'tempo_permanencia')}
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