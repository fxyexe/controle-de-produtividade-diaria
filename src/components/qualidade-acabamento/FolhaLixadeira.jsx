import React from 'react';
import { Input } from "@/components/ui/input";

// Linhas fixas da lixadeira: hora, tipo (Lix.1, Lix.2, CAL), calibre (CH1,CH2,CH3)
const LINHAS_BASE = [
  { hora: '07:30', tipo: 'Lix.1' },
  { hora: '07:40', tipo: 'Lix.2( )' },
  { hora: '07:40', tipo: 'CAL.( )' },
  { hora: '09:30', tipo: 'Lix.1' },
  { hora: '09:35', tipo: 'Lix.2( )' },
  { hora: '09:35', tipo: 'CAL.( )' },
  { hora: '11:30', tipo: 'Lix.1' },
  { hora: '11:35', tipo: 'Lix.2( )' },
  { hora: '11:35', tipo: 'CAL.( )' },
  { hora: '13:30', tipo: 'Lix.1' },
  { hora: '13:40', tipo: 'Lix.2( )' },
  { hora: '13:40', tipo: 'CAL.( )' },
  { hora: '14:30', tipo: 'Lix.1' },
  { hora: '14:35', tipo: 'Lix.2( )' },
  { hora: '14:35', tipo: 'CAL.( )' },
  { hora: '15:30', tipo: 'Lix.1' },
  { hora: '15:35', tipo: 'Lix.2( )' },
  { hora: '15:35', tipo: 'CAL.( )' },
  { hora: '16:30', tipo: 'Lix.1' },
  { hora: '16:35', tipo: 'Lix.2( )' },
  { hora: '16:35', tipo: 'CAL.( )' },
];

const CALIBRES = ['CH1', 'CH2', 'CH3'];

export default function FolhaLixadeira({ folha, onChange, readOnly }) {
  // Cada linha base gera 3 sub-linhas (CH1, CH2, CH3)
  const totalLinhas = LINHAS_BASE.length * 3;
  const getRegistros = () => {
    if (folha?.registros_lixadeira?.length) return folha.registros_lixadeira;
    const arr = [];
    LINHAS_BASE.forEach(lb => {
      CALIBRES.forEach(cal => {
        arr.push({ hora: lb.hora, tipo: lb.tipo, calibre: cal, produto: '', pedido: '', esp1: '', esp2: '', esp3: '', esp4: '', esp5: '', umidade: '' });
      });
    });
    return arr;
  };

  const registros = getRegistros();

  const update = (idx, campo, valor) => {
    const novos = [...registros];
    novos[idx] = { ...novos[idx], [campo]: valor };
    onChange({ registros_lixadeira: novos });
  };

  // Agrupar por hora+tipo para exibir rowspan
  return (
    <div className="overflow-x-auto">
      {/* Especificações */}
      <div className="mb-4 flex gap-4 flex-wrap text-xs">
        <div className="border border-slate-300 rounded p-2">
          <div className="font-bold mb-1 text-center">Especificações espessura PS1-22</div>
          <table className="border-collapse">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-2 py-1">mm</th>
                <th className="border border-slate-300 px-2 py-1">Pol</th>
                <th className="border border-slate-300 px-2 py-1">Mín.</th>
                <th className="border border-slate-300 px-2 py-1">Máx.</th>
              </tr>
            </thead>
            <tbody>
              <tr><td className="border border-slate-300 px-2 py-1">12</td><td className="border border-slate-300 px-2 py-1">15/32</td><td className="border border-slate-300 px-2 py-1">11,2</td><td className="border border-slate-300 px-2 py-1">12,7</td></tr>
              <tr><td className="border border-slate-300 px-2 py-1">15</td><td className="border border-slate-300 px-2 py-1">19/32</td><td className="border border-slate-300 px-2 py-1">14,3</td><td className="border border-slate-300 px-2 py-1">15,9</td></tr>
              <tr><td className="border border-slate-300 px-2 py-1">18</td><td className="border border-slate-300 px-2 py-1">23/32</td><td className="border border-slate-300 px-2 py-1">17,5</td><td className="border border-slate-300 px-2 py-1">19</td></tr>
            </tbody>
          </table>
        </div>
        <div className="border border-slate-300 rounded p-2 flex items-center justify-center">
          <div className="text-center">
            <div className="font-bold">Especificações espessura CE4</div>
            <div className="text-lg mt-1">± 0,7mm</div>
          </div>
        </div>
      </div>

      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-300 px-2 py-2">Horas</th>
            <th className="border border-slate-300 px-2 py-2"></th>
            <th className="border border-slate-300 px-2 py-2">CH</th>
            <th className="border border-slate-300 px-2 py-2 min-w-[120px]">Produto</th>
            <th className="border border-slate-300 px-2 py-2 min-w-[80px]">Pedido</th>
            <th className="border border-slate-300 px-2 py-2" colSpan={5}>Espessuras</th>
            <th className="border border-slate-300 px-2 py-2">Umidade</th>
          </tr>
          <tr className="bg-slate-50">
            <th className="border border-slate-300" colSpan={5}></th>
            {[1,2,3,4,5].map(n => <th key={n} className="border border-slate-300 px-1 py-1 w-14">{n}</th>)}
            <th className="border border-slate-300"></th>
          </tr>
        </thead>
        <tbody>
          {LINHAS_BASE.map((lb, lbIdx) => (
            CALIBRES.map((cal, calIdx) => {
              const idx = lbIdx * 3 + calIdx;
              const row = registros[idx] || {};
              return (
                <tr key={idx} className={lbIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                  {calIdx === 0 && (
                    <td rowSpan={3} className="border border-slate-300 px-2 py-1 text-center font-semibold align-middle">{lb.hora}</td>
                  )}
                  {calIdx === 0 && (
                    <td rowSpan={3} className="border border-slate-300 px-2 py-1 text-center text-xs align-middle">{lb.tipo}</td>
                  )}
                  <td className="border border-slate-300 px-2 py-1 text-center font-medium text-blue-700">{cal}</td>
                  <td className="border border-slate-300 p-0">
                    <Input value={row.produto || ''} onChange={e => update(idx, 'produto', e.target.value)} readOnly={readOnly}
                      className="border-0 rounded-none h-7 text-xs" />
                  </td>
                  <td className="border border-slate-300 p-0">
                    <Input value={row.pedido || ''} onChange={e => update(idx, 'pedido', e.target.value)} readOnly={readOnly}
                      className="border-0 rounded-none h-7 text-xs text-center" />
                  </td>
                  {[1,2,3,4,5].map(n => (
                    <td key={n} className="border border-slate-300 p-0 w-14">
                      <Input type="number" value={row[`esp${n}`] ?? ''} onChange={e => update(idx, `esp${n}`, e.target.value)} readOnly={readOnly}
                        className="border-0 rounded-none h-7 text-xs text-center" />
                    </td>
                  ))}
                  <td className="border border-slate-300 p-0 w-20">
                    {calIdx === 0 && (
                      <Input type="number" value={row.umidade ?? ''} onChange={e => update(idx, 'umidade', e.target.value)} readOnly={readOnly}
                        className="border-0 rounded-none h-7 text-xs text-center" />
                    )}
                  </td>
                </tr>
              );
            })
          ))}
        </tbody>
      </table>
    </div>
  );
}