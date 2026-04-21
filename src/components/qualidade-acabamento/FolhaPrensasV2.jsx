import React from 'react';
import { Input } from "@/components/ui/input";

const HORAS_DIA = ['07:30', '10:00', '13:30', '15:30'];
const HORAS_NOITE = ['18:00', '20:30', '22:30', '00:30'];
const NUM_PRENSAS = 9;

function buildDefaultRows(turno) {
  const horas = turno === 'noite' ? HORAS_NOITE : HORAS_DIA;
  const rows = [];
  horas.forEach(hora => {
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
  return rows;
}

export default function FolhaPrensasV2({ registros, onChange, readOnly = false, turno = 'dia', celulasEditadas = [], onCelulaEditada }) {
  const defaultRows = buildDefaultRows(turno);
  const rows = (!registros || registros.length === 0)
    ? defaultRows
    : defaultRows.map((def, i) => registros[i] ? { ...def, ...registros[i] } : def);

  const update = (idx, field, val) => {
    onChange(rows.map((r, i) => i === idx ? { ...r, [field]: val } : r));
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
            <th className="border border-slate-400 px-1 py-1 w-14 text-center">Horas</th>
            <th className="border border-slate-400 px-1 py-1 w-12 text-center">Nº Prensa</th>
            <th className="border border-slate-400 px-1 py-1 text-center min-w-[80px]">Produto</th>
            <th className="border border-slate-400 px-1 py-1 text-center min-w-[80px]">Pedido</th>
            <th className="border border-slate-400 px-1 py-1 w-16 text-center">Temp. (°C) Prensa</th>
            <th className="border border-slate-400 px-1 py-1 w-14 text-center">Medida 1</th>
            <th className="border border-slate-400 px-1 py-1 w-14 text-center">Medida 2</th>
            <th className="border border-slate-400 px-1 py-1 w-14 text-center">Medida 3</th>
            <th className="border border-slate-400 px-1 py-1 w-14 text-center">Medida 4</th>
            <th className="border border-slate-400 px-1 py-1 w-14 text-center">Medida 5</th>
            <th className="border border-slate-400 px-1 py-1 w-14 text-center">Medida 6</th>
            <th className="border border-slate-400 px-1 py-1 w-14 text-center">Aperto</th>
            <th className="border border-slate-400 px-1 py-1 w-16 text-center">Tempo de Permanência (Min)</th>
          </tr>
        </thead>
        <tbody>
          {(turno === 'noite' ? HORAS_NOITE : HORAS_DIA).map((hora, horaIdx) => {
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
                  <td className={`border border-slate-400 p-0 ${topBorder} ${bottomBorder}`}>{inp(idx, 'produto', true)}</td>
                  <td className={`border border-slate-400 p-0 ${topBorder} ${bottomBorder}`}>{inp(idx, 'pedido', true)}</td>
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