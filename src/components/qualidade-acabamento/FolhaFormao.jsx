import React from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Plus, Trash2 } from "lucide-react";

const calcularMedia = (f1, f2, f3) => {
  const vals = [f1, f2, f3].map(v => parseFloat(v)).filter(v => !isNaN(v));
  if (vals.length === 0) return '';
  return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1);
};

export default function FolhaFormao({ folha, onChange, readOnly }) {
  const registros = folha?.registros_formao || Array.from({ length: 30 }, () => ({
    hora: '', produto: '', pedido: '', n_prensa: '', esp_min: '', esp_max: '', fibra1: '', fibra2: '', fibra3: '', media: ''
  }));

  const update = (idx, campo, valor) => {
    const novos = [...registros];
    novos[idx] = { ...novos[idx], [campo]: valor };
    // Auto-calcular média
    if (['fibra1', 'fibra2', 'fibra3'].includes(campo)) {
      const r = novos[idx];
      const f1 = campo === 'fibra1' ? valor : r.fibra1;
      const f2 = campo === 'fibra2' ? valor : r.fibra2;
      const f3 = campo === 'fibra3' ? valor : r.fibra3;
      novos[idx].media = calcularMedia(f1, f2, f3);
    }
    onChange({ registros_formao: novos });
  };

  const addLinha = () => {
    const novos = [...registros, { hora: '', produto: '', pedido: '', n_prensa: '', esp_min: '', esp_max: '', fibra1: '', fibra2: '', fibra3: '', media: '' }];
    onChange({ registros_formao: novos });
  };

  const removeLinha = (idx) => {
    const novos = registros.filter((_, i) => i !== idx);
    onChange({ registros_formao: novos });
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-300 px-2 py-2 w-20">Horas</th>
            <th className="border border-slate-300 px-2 py-2 min-w-[160px]">Produto</th>
            <th className="border border-slate-300 px-2 py-2 w-24">Pedido</th>
            <th className="border border-slate-300 px-2 py-2 w-24">Nº da Prensa</th>
            <th className="border border-slate-300 px-2 py-2" colSpan={2}>Espessura</th>
            <th className="border border-slate-300 px-2 py-2" colSpan={4}>% Fibras</th>
            {!readOnly && <th className="border border-slate-300 px-2 py-2 w-10"></th>}
          </tr>
          <tr className="bg-slate-50 text-xs">
            <th className="border border-slate-300" colSpan={4}></th>
            <th className="border border-slate-300 px-2 py-1">Mín.</th>
            <th className="border border-slate-300 px-2 py-1">Máx.</th>
            <th className="border border-slate-300 px-2 py-1 w-16">1</th>
            <th className="border border-slate-300 px-2 py-1 w-16">2</th>
            <th className="border border-slate-300 px-2 py-1 w-16">3</th>
            <th className="border border-slate-300 px-2 py-1 w-20">Média</th>
            {!readOnly && <th className="border border-slate-300"></th>}
          </tr>
        </thead>
        <tbody>
          {registros.map((row, idx) => (
            <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
              <td className="border border-slate-300 p-0">
                <Input value={row.hora || ''} onChange={e => update(idx, 'hora', e.target.value)} readOnly={readOnly}
                  className="border-0 rounded-none h-8 text-sm text-center" placeholder="00:00" />
              </td>
              <td className="border border-slate-300 p-0">
                <Input value={row.produto || ''} onChange={e => update(idx, 'produto', e.target.value)} readOnly={readOnly}
                  className="border-0 rounded-none h-8 text-sm" />
              </td>
              <td className="border border-slate-300 p-0">
                <Input value={row.pedido || ''} onChange={e => update(idx, 'pedido', e.target.value)} readOnly={readOnly}
                  className="border-0 rounded-none h-8 text-sm text-center" />
              </td>
              <td className="border border-slate-300 p-0">
                <Input value={row.n_prensa || ''} onChange={e => update(idx, 'n_prensa', e.target.value)} readOnly={readOnly}
                  className="border-0 rounded-none h-8 text-sm text-center" />
              </td>
              <td className="border border-slate-300 p-0 w-16">
                <Input type="number" value={row.esp_min ?? ''} onChange={e => update(idx, 'esp_min', e.target.value)} readOnly={readOnly}
                  className="border-0 rounded-none h-8 text-sm text-center" />
              </td>
              <td className="border border-slate-300 p-0 w-16">
                <Input type="number" value={row.esp_max ?? ''} onChange={e => update(idx, 'esp_max', e.target.value)} readOnly={readOnly}
                  className="border-0 rounded-none h-8 text-sm text-center" />
              </td>
              {[1,2,3].map(n => (
                <td key={n} className="border border-slate-300 p-0 w-16">
                  <Input type="number" value={row[`fibra${n}`] ?? ''} onChange={e => update(idx, `fibra${n}`, e.target.value)} readOnly={readOnly}
                    className="border-0 rounded-none h-8 text-sm text-center" />
                </td>
              ))}
              <td className="border border-slate-300 px-2 py-1 text-center font-semibold text-green-700 bg-green-50 w-20">
                {row.media || ''}
              </td>
              {!readOnly && (
                <td className="border border-slate-300 px-1 py-1 text-center">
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