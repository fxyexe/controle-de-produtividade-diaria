import React from 'react';
import { Input } from '@/components/ui/input';
import { Trash2, Printer } from 'lucide-react';

function calcularM3(item) {
  const esp = parseFloat(item.espessura);
  const comp = parseFloat(item.comprimento);
  const larg = parseFloat(item.largura);
  const nfa = parseFloat(item.num_folhas_altura);
  const desconto = parseFloat(item.desconto);

  if (isNaN(nfa) || isNaN(comp) || isNaN(larg)) return null;

  if (!isNaN(desconto) && desconto > 0) {
    return (nfa * (larg / 100) * (comp / 100)) - desconto;
  } else if (!isNaN(esp)) {
    return (esp / 1000) * (comp / 100) * (larg / 100) * nfa;
  }
  return null;
}

const COLS = [
  { field: 'hora', label: 'Hora', width: 60, type: 'text' },
  { field: 'especie', label: 'Espécie', width: 90, type: 'text' },
  { field: 'material', label: 'Material', width: 130, type: 'text' },
  { field: 'umidade', label: 'Umid %', width: 65, type: 'number' },
  { field: 'espessura', label: 'Esp (mm)', width: 70, type: 'number' },
  { field: 'comprimento', label: 'Comp (cm)', width: 80, type: 'number' },
  { field: 'largura', label: 'Larg (cm)', width: 80, type: 'number' },
  { field: 'num_folhas_altura', label: 'Nº Folhas/Alt', width: 90, type: 'number' },
  { field: 'desconto', label: 'Desconto', width: 75, type: 'number' },
];

export default function TabelaItensSecador({ itens, onChange, readOnly = false, onImprimirItem, folha }) {
  const atualizar = (idx, field, value) => {
    const novos = itens.map((item, i) => {
      if (i !== idx) return item;
      const updated = { ...item, [field]: value };
      const m3 = calcularM3(updated);
      updated.m3 = m3 != null ? parseFloat(m3.toFixed(6)) : item.m3;
      return updated;
    });
    onChange(novos);
  };

  const remover = (idx) => {
    onChange(itens.filter((_, i) => i !== idx));
  };

  const adicionar = () => {
    const hora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    onChange([...itens, {
      hora, especie: '', material: '', umidade: '', espessura: '', comprimento: '',
      largura: '', num_folhas_altura: '', desconto: '', m3: null,
    }]);
  };

  const totalM3 = itens.reduce((acc, it) => acc + (Number(it.m3) || 0), 0);

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="border-collapse text-xs w-full" style={{ minWidth: 900 }}>
          <thead className="bg-slate-800 text-white">
            <tr>
              <th className="px-1 py-1.5 border-r border-slate-600 text-center w-8">#</th>
              {COLS.map(c => (
                <th key={c.field} className="px-1 py-1.5 border-r border-slate-600 text-center" style={{ minWidth: c.width }}>
                  {c.label}
                </th>
              ))}
              <th className="px-1 py-1.5 border-r border-slate-600 text-center bg-green-700" style={{ minWidth: 80 }}>M³ Calc.</th>
              {!readOnly && <th className="px-1 py-1.5 text-center" style={{ minWidth: 64 }}>Ações</th>}
            </tr>
          </thead>
          <tbody>
            {itens.map((item, idx) => (
              <tr key={idx} className={idx % 2 === 0 ? 'bg-white hover:bg-blue-50' : 'bg-slate-50 hover:bg-blue-50'}>
                <td className="border border-slate-300 text-center text-slate-400 py-0.5">{idx + 1}</td>
                {COLS.map(c => (
                  <td key={c.field} className="border border-slate-300 p-0">
                    {readOnly ? (
                      <span className="block text-center px-1 py-1">{item[c.field] ?? ''}</span>
                    ) : (
                      <Input
                        type={c.type}
                        value={item[c.field] ?? ''}
                        onChange={e => atualizar(idx, c.field, e.target.value)}
                        className="h-7 border-0 rounded-none text-center text-xs focus:ring-1 focus:ring-blue-400 bg-transparent"
                      />
                    )}
                  </td>
                ))}
                <td className="border border-slate-300 text-center font-bold text-green-700 py-0.5 px-1 bg-green-50">
                  {item.m3 != null ? Number(item.m3).toFixed(4) : <span className="text-slate-300">—</span>}
                </td>
                {!readOnly && (
                  <td className="border border-slate-300 text-center py-0.5">
                    <div className="flex gap-1 justify-center">
                      <button onClick={() => onImprimirItem && onImprimirItem(item, idx)}
                        className="p-1 text-blue-600 hover:text-blue-800" title="Imprimir etiqueta">
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => remover(idx)}
                        className="p-1 text-red-500 hover:text-red-700" title="Remover">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
            {itens.length === 0 && (
              <tr>
                <td colSpan={COLS.length + (readOnly ? 2 : 3)} className="py-8 text-center text-slate-400">
                  Nenhum item. Clique em "+ Adicionar Item" para começar.
                </td>
              </tr>
            )}
          </tbody>
          {itens.length > 0 && (
            <tfoot>
              <tr className="bg-slate-800 text-white font-bold">
                <td colSpan={COLS.length + 1} className="px-3 py-1.5 text-right text-xs">TOTAL M³:</td>
                <td className="px-3 py-1.5 text-center text-green-300">{totalM3.toFixed(4)}</td>
                {!readOnly && <td />}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      {!readOnly && (
        <button onClick={adicionar}
          className="mt-2 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1">
          + Adicionar Item
        </button>
      )}
    </div>
  );
}