import React from 'react';
import { Input } from "@/components/ui/input";

const LINHAS_DIA = [
  { serra: 1, hora: '07:30' }, { serra: 2, hora: '07:40' },
  { serra: 1, hora: '09:30' }, { serra: 2, hora: '09:40' },
  { serra: 1, hora: '11:30' }, { serra: 2, hora: '11:40' },
  { serra: 1, hora: '13:30' }, { serra: 2, hora: '13:40' },
  { serra: 1, hora: '14:30' }, { serra: 2, hora: '14:40' },
  { serra: 1, hora: '15:30' }, { serra: 2, hora: '15:40' },
  { serra: 1, hora: '16:30' }, { serra: 2, hora: '16:40' },
];

const LINHAS_NOITE = [
  { serra: 1, hora: '17:30' }, { serra: 2, hora: '17:40' },
  { serra: 1, hora: '19:30' }, { serra: 2, hora: '19:40' },
  { serra: 1, hora: '20:30' }, { serra: 2, hora: '20:40' },
  { serra: 1, hora: '22:30' }, { serra: 2, hora: '22:40' },
  { serra: 1, hora: '23:30' }, { serra: 2, hora: '23:40' },
  { serra: 1, hora: '00:30' }, { serra: 2, hora: '00:40' },
  { serra: 1, hora: '01:30' }, { serra: 2, hora: '01:40' },
];

function initRegistros(turno) {
  const linhas = turno === 'noite' ? LINHAS_NOITE : LINHAS_DIA;
  return linhas.map(l => ({ ...l, produto: '', pedido: '', comp: '', larg: '', esquadro: '' }));
}

export default function FolhaEsquadrejadeira({ registros = [], onChange, readOnly = false, turno = 'dia', celulasEditadas = [], onCelulaEditada }) {
  const rows = registros.length ? registros : initRegistros(turno);

  const update = (idx, field, val) => {
    const updated = rows.map((r, i) => i === idx ? { ...r, [field]: val } : r);
    onChange(updated);
    if (onCelulaEditada) onCelulaEditada(`${idx}:${field}`);
  };

  const cell = "border border-slate-400 px-1 py-0.5 text-xs text-center";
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
        className={`h-7 text-xs border-0 rounded-none text-center p-0 focus:outline-none focus:ring-1 focus:ring-blue-400 w-full ${bgClass}`}
      />
    );
    return (
      <Input
        value={val}
        onChange={e => update(idx, field, e.target.value)}
        readOnly={readOnly}
        className={`w-full h-7 text-xs border-0 rounded-none text-center p-0 focus:ring-1 focus:ring-blue-400 ${bgClass}`}
      />
    );
  };

  return (
    <div className="overflow-x-auto">
      {/* Tolerância */}
      <table className="border-collapse text-xs mb-4 mx-auto">
        <thead>
          <tr><th colSpan={4} className="border border-slate-400 px-4 py-1 bg-slate-100 text-center font-semibold">Tolerância Dimensões</th></tr>
          <tr>
            <th className="border border-slate-400 px-3 py-1 bg-slate-50">Dimensões</th>
            <th className="border border-slate-400 px-3 py-1 bg-slate-50">Comprimento</th>
            <th className="border border-slate-400 px-3 py-1 bg-slate-50">Largura</th>
            <th className="border border-slate-400 px-3 py-1 bg-slate-50">Esquadro</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className={`${cell} font-medium`} rowSpan={2}>2500 X 1250mm</td>
            <td className={cell}>Máx 2500mm</td>
            <td className={cell}>Máx 1250mm</td>
            <td className={`${cell} font-medium`} rowSpan={2}>Mín 0,0mm</td>
          </tr>
          <tr><td className={cell}>Mín 2498mm</td><td className={cell}>Mín 1248mm</td></tr>
          <tr>
            <td className={`${cell} font-medium`} rowSpan={2}>2440 x 1220mm</td>
            <td className={cell}>Máx 2440mm</td>
            <td className={cell}>Máx 1220mm</td>
            <td className={`${cell} font-medium`} rowSpan={2}>Máx 0,2mm</td>
          </tr>
          <tr><td className={cell}>Mín 2438mm</td><td className={cell}>Mín 1218mm</td></tr>
        </tbody>
      </table>

      {/* Tabela principal */}
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-400 px-2 py-1.5 w-12">Serra</th>
            <th className="border border-slate-400 px-2 py-1.5 w-16">Horas</th>
            <th className="border border-slate-400 px-2 py-1.5 min-w-[80px]">Produto</th>
            <th className="border border-slate-400 px-2 py-1.5 min-w-[80px]">Pedido</th>
            <th className="border border-slate-400 px-2 py-1.5 w-20">Comp.</th>
            <th className="border border-slate-400 px-2 py-1.5 w-20">Larg.</th>
            <th className="border border-slate-400 px-2 py-1.5 w-20">Esquadro</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={idx} className={idx % 4 < 2 ? 'bg-white' : 'bg-slate-50/50'}>
              <td className="border border-slate-400 text-center font-semibold py-0.5">{row.serra}</td>
              <td className="border border-slate-400 text-center py-0.5 font-medium">{row.hora}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'produto', true)}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'pedido', true)}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'comp')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'larg')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'esquadro')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}