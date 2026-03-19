import React from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Plus, Trash2 } from "lucide-react";

// Horários fixos com máquinas conforme o RQ-17
const HORARIOS = [
  '07:30','07:40','07:50',
  '09:30','09:40','09:45','09:50',
  '11:30','11:40','11:45','11:50',
  '13:30','13:40','13:50',
  '14:30','14:35','14:40','14:45','14:50',
  '15:30','15:35','15:40','15:50',
  '16:30','16:35','16:40','16:45','16:50',
];

export default function FolhaProdutoAcabado({ folha, onChange, readOnly }) {
  const registros = folha?.registros_produto_acabado || HORARIOS.map(hora => ({
    hora, maquina: '', leitura: '', produto: '', pedido: '', altura_borda_67: '', altura_borda_90: '', cliente: '', box: '', ruim: '', pintura_caixas: '', pintura_ruim: ''
  }));

  const update = (idx, campo, valor) => {
    const novos = [...registros];
    novos[idx] = { ...novos[idx], [campo]: valor };
    onChange({ registros_produto_acabado: novos });
  };

  const addLinha = () => {
    const novos = [...registros, { hora: '', maquina: '', leitura: '', produto: '', pedido: '', altura_borda_67: '', altura_borda_90: '', cliente: '', box: '', ruim: '', pintura_caixas: '', pintura_ruim: '' }];
    onChange({ registros_produto_acabado: novos });
  };

  const removeLinha = (idx) => {
    const novos = registros.filter((_, i) => i !== idx);
    onChange({ registros_produto_acabado: novos });
  };

  return (
    <div className="overflow-x-auto">
      {/* Tabela de Espessuras PS1-22 */}
      <div className="mb-4 border border-slate-300 rounded inline-block text-xs">
        <div className="bg-slate-100 text-center font-bold px-4 py-1 border-b border-slate-300">ESPESSURAS PS1-22</div>
        <div className="p-2 grid grid-cols-2 gap-4">
          <div>
            <div className="font-semibold mb-1">Altura dos Topos:</div>
            <table className="border-collapse">
              <thead><tr className="bg-slate-50"><th className="border border-slate-300 px-2 py-1">mm</th><th className="border border-slate-300 px-2 py-1">Mín.</th><th className="border border-slate-300 px-2 py-1">Máx.</th></tr></thead>
              <tbody>
                {[['9','8,27','9,47'],['12','11,24','12,58'],['15','14,15','15,85'],['18','17,06','18,74'],['21','19','20,8'],['25','23,97','25,63'],['27','25,25','27,01'],['30','28,1','30,9']].map(([mm,min,max]) => (
                  <tr key={mm}><td className="border border-slate-300 px-2 py-0.5">{mm}</td><td className="border border-slate-300 px-2 py-0.5">{min}</td><td className="border border-slate-300 px-2 py-0.5">{max}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <div className="font-semibold mb-1 text-center">Altura dos Bordos:</div>
            <div className="text-center mb-1">Cot. 67cm e 90cm</div>
            <table className="border-collapse">
              <thead><tr className="bg-slate-50"><th className="border border-slate-300 px-2 py-1">mm</th><th className="border border-slate-300 px-2 py-1">Mín.</th><th className="border border-slate-300 px-2 py-1">Máx.</th></tr></thead>
              <tbody>
                {[['9','8,0','9,5'],['12','11,0','12,7'],['15','13,5','16'],['18','17','19'],['21','20','21,9'],['25','24','26'],['27','26','27,5'],['30','29','31']].map(([mm,min,max]) => (
                  <tr key={mm}><td className="border border-slate-300 px-2 py-0.5">{mm}</td><td className="border border-slate-300 px-2 py-0.5">{min}</td><td className="border border-slate-300 px-2 py-0.5">{max}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-300 px-2 py-2 w-16">Hora</th>
            <th className="border border-slate-300 px-2 py-2 w-16">Máq.</th>
            <th className="border border-slate-300 px-2 py-2 w-16">Leitura</th>
            <th className="border border-slate-300 px-2 py-2 min-w-[120px]">Produto</th>
            <th className="border border-slate-300 px-2 py-2 w-20">Pedido</th>
            <th className="border border-slate-300 px-2 py-2 w-20">Alt. Borda 67cm</th>
            <th className="border border-slate-300 px-2 py-2 w-20">Alt. Borda 90cm</th>
            <th className="border border-slate-300 px-2 py-2 w-24">Cliente</th>
            <th className="border border-slate-300 px-2 py-2 w-16">Box</th>
            <th className="border border-slate-300 px-2 py-2 w-16">Ruim</th>
            <th className="border border-slate-300 px-2 py-2 w-20">Pintura Cx.</th>
            <th className="border border-slate-300 px-2 py-2 w-20">Pintura Ruim</th>
            {!readOnly && <th className="border border-slate-300 w-10"></th>}
          </tr>
        </thead>
        <tbody>
          {registros.map((row, idx) => (
            <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
              <td className="border border-slate-300 px-2 py-1 text-center font-medium">{row.hora}</td>
              <td className="border border-slate-300 p-0">
                <Input value={row.maquina || ''} onChange={e => update(idx, 'maquina', e.target.value)} readOnly={readOnly}
                  className="border-0 rounded-none h-7 text-xs text-center" />
              </td>
              <td className="border border-slate-300 p-0">
                <Input value={row.leitura || ''} onChange={e => update(idx, 'leitura', e.target.value)} readOnly={readOnly}
                  className="border-0 rounded-none h-7 text-xs text-center" />
              </td>
              <td className="border border-slate-300 p-0">
                <Input value={row.produto || ''} onChange={e => update(idx, 'produto', e.target.value)} readOnly={readOnly}
                  className="border-0 rounded-none h-7 text-xs" />
              </td>
              <td className="border border-slate-300 p-0">
                <Input value={row.pedido || ''} onChange={e => update(idx, 'pedido', e.target.value)} readOnly={readOnly}
                  className="border-0 rounded-none h-7 text-xs text-center" />
              </td>
              <td className="border border-slate-300 p-0">
                <Input type="number" value={row.altura_borda_67 ?? ''} onChange={e => update(idx, 'altura_borda_67', e.target.value)} readOnly={readOnly}
                  className="border-0 rounded-none h-7 text-xs text-center" />
              </td>
              <td className="border border-slate-300 p-0">
                <Input type="number" value={row.altura_borda_90 ?? ''} onChange={e => update(idx, 'altura_borda_90', e.target.value)} readOnly={readOnly}
                  className="border-0 rounded-none h-7 text-xs text-center" />
              </td>
              <td className="border border-slate-300 p-0">
                <Input value={row.cliente || ''} onChange={e => update(idx, 'cliente', e.target.value)} readOnly={readOnly}
                  className="border-0 rounded-none h-7 text-xs" />
              </td>
              <td className="border border-slate-300 p-0">
                <Input value={row.box || ''} onChange={e => update(idx, 'box', e.target.value)} readOnly={readOnly}
                  className="border-0 rounded-none h-7 text-xs text-center" />
              </td>
              <td className="border border-slate-300 p-0">
                <Input value={row.ruim || ''} onChange={e => update(idx, 'ruim', e.target.value)} readOnly={readOnly}
                  className="border-0 rounded-none h-7 text-xs text-center" />
              </td>
              <td className="border border-slate-300 p-0">
                <Input value={row.pintura_caixas || ''} onChange={e => update(idx, 'pintura_caixas', e.target.value)} readOnly={readOnly}
                  className="border-0 rounded-none h-7 text-xs text-center" />
              </td>
              <td className="border border-slate-300 p-0">
                <Input value={row.pintura_ruim || ''} onChange={e => update(idx, 'pintura_ruim', e.target.value)} readOnly={readOnly}
                  className="border-0 rounded-none h-7 text-xs text-center" />
              </td>
              {!readOnly && (
                <td className="border border-slate-300 px-1 text-center">
                  <Button size="sm" variant="ghost" onClick={() => removeLinha(idx)} className="h-6 w-6 p-0 text-red-400 hover:text-red-600">
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {!readOnly && (
        <Button onClick={addLinha} variant="outline" size="sm" className="mt-2">
          <Plus className="w-4 h-4 mr-1" /> Adicionar linha
        </Button>
      )}
    </div>
  );
}