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
            <th className="border border-slate-400 px-1 py-1 w-14 text-center" rowSpan={2}>Horas</th>
            <th className="border border-slate-400 px-1 py-1 w-12 text-center" rowSpan={2}>Nº Prensa</th>
            <th className="border border-slate-400 px-1 py-1 text-center" rowSpan={2}>Produto</th>
            <th className="border border-slate-400 px-1 py-1 w-20 text-center" rowSpan={2}>Pedido</th>
            <th className="border border-slate-400 px-1 py-1 w-16 text-center" rowSpan={2}>Temp. (°C) Prensa</th>
            <th className="border border-slate-400 px-1 py-1 w-14 text-center" rowSpan={2}>Medida 1</th>
            <th className="border border-slate-400 px-1 py-1 w-14 text-center" rowSpan={2}>Medida 2</th>
            <th className="border border-slate-400 px-1 py-1 w-14 text-center" rowSpan={2}>Medida 3</th>
            <th className="border border-slate-400 px-1 py-1 w-42 text-center font-bold bg-slate-200" colSpan={3}>Temp. (°C) Pratos</th>
            <th className="border border-slate-400 px-1 py-1 w-14 text-center" rowSpan={2}>Aperto</th>
            <th className="border border-slate-400 px-1 py-1 w-16 text-center" rowSpan={2}>Tempo de Permanência (Min)</th>
          </tr>
          <tr className="bg-slate-100">
            <th className="border border-slate-400 px-1 py-1 w-14 text-center">Medida 4</th>
            <th className="border border-slate-400 px-1 py-1 w-14 text-center">Medida 5</th>
            <th className="border border-slate-400 px-1 py-1 w-14 text-center">Medida 6</th>
          </tr>
        </thead>
        <tbody>
          {HORAS.map((hora, horaIdx) => {
            const base = horaIdx * NUM_PRENSAS;
            return Array.from({ length: NUM_PRENSAS }, (_, p) => {
              const idx = base + p;
              const isFirst = p === 0;
              const isLast = p === NUM_PRENSAS - 1;
              const topBorder = isFirst ? 'border-t-2 border-t-slate-600' : '';
              const bottomBorder = isLast ? 'border-b-2 border-b-slate-600' : '';
              const groupBorder = `border-l-2 border-l-slate-600 border-r-2 border-r-slate-600 ${topBorder} ${bottomBorder}`;
              return (
                <tr key={idx} className={p % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                  {/* Hora com rowSpan apenas nesta coluna */}
                  {isFirst && (
                    <td
                      className={`border border-slate-400 text-center font-bold text-xs bg-slate-100 border-2 border-slate-600`}
                      rowSpan={NUM_PRENSAS}
                    >
                      {hora}
                    </td>
                  )}
                  {/* Todas as outras colunas: 1 célula por prensa */}
                  <td className={`border border-slate-400 text-center font-medium py-0.5 text-xs bg-slate-50 ${topBorder} ${bottomBorder} border-l-2 border-l-slate-600`}>
                    {String(p + 1).padStart(2, '0')}
                  </td>
                  <td className={`border border-slate-400 p-0 ${topBorder} ${bottomBorder}`}>{inp(idx, 'produto')}</td>
                  <td className={`border border-slate-400 p-0 ${topBorder} ${bottomBorder}`}>{inp(idx, 'pedido')}</td>
                  <td className={`border border-slate-400 p-0 ${topBorder} ${bottomBorder}`}>{inp(idx, 'temp_prensa')}</td>
                  <td className={`border border-slate-400 p-0 ${topBorder} ${bottomBorder}`}>{inp(idx, 'medida1')}</td>
                  <td className={`border border-slate-400 p-0 ${topBorder} ${bottomBorder}`}>{inp(idx, 'medida2')}</td>
                  <td className={`border border-slate-400 p-0 ${topBorder} ${bottomBorder}`}>{inp(idx, 'medida3')}</td>
                  <td className={`border border-slate-400 p-0 ${topBorder} ${bottomBorder}`}>{inp(idx, 'medida4')}</td>
                  <td className={`border border-slate-400 p-0 ${topBorder} ${bottomBorder}`}>{inp(idx, 'medida5')}</td>
                  <td className={`border border-slate-400 p-0 ${topBorder} ${bottomBorder}`}>{inp(idx, 'medida6')}</td>
                  <td className={`border border-slate-400 p-0 ${topBorder} ${bottomBorder}`}>{inp(idx, 'aperto')}</td>
                  <td className={`border border-slate-400 p-0 border-r-2 border-r-slate-600 ${topBorder} ${bottomBorder}`}>{inp(idx, 'tempo_permanencia')}</td>
                </tr>
              );
            });
          })}
        </tbody>
      </table>
    </div>
  );
}