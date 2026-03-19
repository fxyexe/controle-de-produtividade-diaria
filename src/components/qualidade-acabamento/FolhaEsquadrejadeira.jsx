import React from 'react';
import { Input } from "@/components/ui/input";

const LINHAS = [
  { serra: 1, hora: '07:30' },
  { serra: 2, hora: '07:40' },
  { serra: 1, hora: '09:30' },
  { serra: 2, hora: '09:40' },
  { serra: 1, hora: '11:30' },
  { serra: 2, hora: '11:40' },
  { serra: 1, hora: '13:30' },
  { serra: 2, hora: '13:40' },
  { serra: 1, hora: '14:30' },
  { serra: 2, hora: '14:40' },
  { serra: 1, hora: '15:30' },
  { serra: 2, hora: '15:40' },
  { serra: 1, hora: '16:30' },
  { serra: 2, hora: '16:40' },
];

export default function FolhaEsquadrejadeira({ folha, onChange, readOnly }) {
  const registros = folha?.registros_esquadrejadeira || LINHAS.map(l => ({ ...l, produto: '', pedido: '', comp: '', larg: '', esquadro: '' }));

  const update = (idx, campo, valor) => {
    const novos = [...registros];
    novos[idx] = { ...novos[idx], [campo]: valor };
    onChange({ registros_esquadrejadeira: novos });
  };

  return (
    <div className="overflow-x-auto">
      {/* Tolerâncias */}
      <div className="mb-4 border border-slate-300 rounded inline-block text-xs">
        <div className="bg-slate-100 text-center font-semibold px-4 py-1 border-b border-slate-300">Tolerância Dimensões</div>
        <table className="border-collapse">
          <thead>
            <tr className="bg-slate-50">
              <th className="border border-slate-300 px-3 py-1">Dimensões</th>
              <th className="border border-slate-300 px-3 py-1">Comprimento</th>
              <th className="border border-slate-300 px-3 py-1">Largura</th>
              <th className="border border-slate-300 px-3 py-1">Esquadro</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td rowSpan={2} className="border border-slate-300 px-3 py-1 font-medium">2500 x 1250mm</td>
              <td className="border border-slate-300 px-3 py-1">Máx 2500mm</td>
              <td className="border border-slate-300 px-3 py-1">Máx 1250mm</td>
              <td rowSpan={2} className="border border-slate-300 px-3 py-1 text-center">Mín 0,0mm</td>
            </tr>
            <tr>
              <td className="border border-slate-300 px-3 py-1">Mín 2498mm</td>
              <td className="border border-slate-300 px-3 py-1">Mín 1248mm</td>
            </tr>
            <tr>
              <td rowSpan={2} className="border border-slate-300 px-3 py-1 font-medium">2440 x 1220mm</td>
              <td className="border border-slate-300 px-3 py-1">Máx 2440mm</td>
              <td className="border border-slate-300 px-3 py-1">Máx 1220mm</td>
              <td rowSpan={2} className="border border-slate-300 px-3 py-1 text-center">Máx 0,2mm</td>
            </tr>
            <tr>
              <td className="border border-slate-300 px-3 py-1">Mín 2438mm</td>
              <td className="border border-slate-300 px-3 py-1">Mín 1218mm</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Tabela principal */}
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-300 px-3 py-2 text-center w-16">Serra</th>
            <th className="border border-slate-300 px-3 py-2 text-center w-20">Horas</th>
            <th className="border border-slate-300 px-3 py-2 text-left">Produto</th>
            <th className="border border-slate-300 px-3 py-2 text-center w-28">Pedido</th>
            <th className="border border-slate-300 px-3 py-2 text-center w-24">Comp.</th>
            <th className="border border-slate-300 px-3 py-2 text-center w-24">Larg.</th>
            <th className="border border-slate-300 px-3 py-2 text-center w-24">Esquadro</th>
          </tr>
        </thead>
        <tbody>
          {registros.map((row, idx) => (
            <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
              <td className="border border-slate-300 px-2 py-1 text-center font-semibold text-blue-700">{row.serra}</td>
              <td className="border border-slate-300 px-2 py-1 text-center font-medium">{row.hora}</td>
              <td className="border border-slate-300 p-0">
                <Input value={row.produto || ''} onChange={e => update(idx, 'produto', e.target.value)} readOnly={readOnly}
                  className="border-0 rounded-none h-8 text-sm" />
              </td>
              <td className="border border-slate-300 p-0">
                <Input value={row.pedido || ''} onChange={e => update(idx, 'pedido', e.target.value)} readOnly={readOnly}
                  className="border-0 rounded-none h-8 text-sm text-center" />
              </td>
              <td className="border border-slate-300 p-0">
                <Input value={row.comp || ''} onChange={e => update(idx, 'comp', e.target.value)} readOnly={readOnly}
                  className="border-0 rounded-none h-8 text-sm text-center" />
              </td>
              <td className="border border-slate-300 p-0">
                <Input value={row.larg || ''} onChange={e => update(idx, 'larg', e.target.value)} readOnly={readOnly}
                  className="border-0 rounded-none h-8 text-sm text-center" />
              </td>
              <td className="border border-slate-300 p-0">
                <Input value={row.esquadro || ''} onChange={e => update(idx, 'esquadro', e.target.value)} readOnly={readOnly}
                  className="border-0 rounded-none h-8 text-sm text-center" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}