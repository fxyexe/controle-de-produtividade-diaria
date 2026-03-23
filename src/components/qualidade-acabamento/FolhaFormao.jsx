import React from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Plus, Trash2 } from "lucide-react";

function emptyRow() {
  return { hora: '', produto: '', pedido: '', n_prensa: '', esp_min: '', esp_max: '', fibra1: '', fibra2: '', fibra3: '', media: '' };
}

function calcMedia(row) {
  const vals = [row.fibra1, row.fibra2, row.fibra3].map(v => parseFloat(v)).filter(v => !isNaN(v));
  if (!vals.length) return '';
  return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1);
}

export default function FolhaFormao({ registros = [], onChange, readOnly = false }) {
  const rows = registros.length ? registros : Array.from({ length: 30 }, emptyRow);

  const update = (idx, field, val) => {
    const updated = rows.map((r, i) => {
      if (i !== idx) return r;
      const updated = { ...r, [field]: val };
      if (['fibra1', 'fibra2', 'fibra3'].includes(field)) {
        updated.media = calcMedia(updated);
      }
      return updated;
    });
    onChange(updated);
  };

  const addRow = () => onChange([...rows, emptyRow()]);
  const removeRow = (idx) => onChange(rows.filter((_, i) => i !== idx));

  const inp = (idx, field, type = 'text') => (
    <Input value={rows[idx]?.[field] ?? ''} onChange={e => update(idx, field, e.target.value)}
      type={type} readOnly={readOnly}
      className="w-full h-7 text-xs border-0 rounded-none text-center p-0 focus:ring-1 focus:ring-blue-400" />
  );

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-400 px-2 py-1.5 w-16">Horas</th>
            <th className="border border-slate-400 px-2 py-1.5">Produto</th>
            <th className="border border-slate-400 px-2 py-1.5 w-24">Pedido</th>
            <th className="border border-slate-400 px-2 py-1.5 w-20">Nº da Prensa</th>
            <th className="border border-slate-400 px-2 py-1.5 w-16 bg-amber-50">Esp. Mín.</th>
            <th className="border border-slate-400 px-2 py-1.5 w-16 bg-amber-50">Esp. Máx.</th>
            <th className="border border-slate-400 px-2 py-1.5 w-14 bg-green-50">Fibra 1</th>
            <th className="border border-slate-400 px-2 py-1.5 w-14 bg-green-50">Fibra 2</th>
            <th className="border border-slate-400 px-2 py-1.5 w-14 bg-green-50">Fibra 3</th>
            <th className="border border-slate-400 px-2 py-1.5 w-16 bg-green-100 font-bold">Média</th>
            {!readOnly && <th className="border border-slate-400 w-8"></th>}
          </tr>
          <tr className="bg-slate-50 text-[10px]">
            <th className="border border-slate-400" colSpan={4}></th>
            <th className="border border-slate-400 text-center bg-amber-50" colSpan={2}>Espessura (mm)</th>
            <th className="border border-slate-400 text-center bg-green-50" colSpan={4}>% Fibras</th>
            {!readOnly && <th className="border border-slate-400"></th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
              <td className="border border-slate-400 p-0">{inp(idx, 'hora')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'produto')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'pedido')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'n_prensa')}</td>
              <td className="border border-slate-400 p-0 bg-amber-50/30">{inp(idx, 'esp_min', 'number')}</td>
              <td className="border border-slate-400 p-0 bg-amber-50/30">{inp(idx, 'esp_max', 'number')}</td>
              <td className="border border-slate-400 p-0 bg-green-50/30">{inp(idx, 'fibra1', 'number')}</td>
              <td className="border border-slate-400 p-0 bg-green-50/30">{inp(idx, 'fibra2', 'number')}</td>
              <td className="border border-slate-400 p-0 bg-green-50/30">{inp(idx, 'fibra3', 'number')}</td>
              <td className="border border-slate-400 p-0 bg-green-100/50 font-semibold text-center text-green-800">
                {row.media || ''}
              </td>
              {!readOnly && (
                <td className="border border-slate-400 p-0 text-center">
                  <button onClick={() => removeRow(idx)} className="text-red-400 hover:text-red-600 p-1">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {!readOnly && (
        <Button onClick={addRow} variant="outline" size="sm" className="mt-2 h-7 text-xs border-green-300 text-green-700 hover:bg-green-50">
          <Plus className="w-3 h-3 mr-1" /> Adicionar linha
        </Button>
      )}
    </div>
  );
}