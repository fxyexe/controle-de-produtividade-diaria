import React from 'react';
import { Input } from "@/components/ui/input";

const NUM_LINHAS = 100;

function initRegistros() {
  return Array.from({ length: NUM_LINHAS }, () => ({
    hora: '', produto: '', pedido: '', n_prensa: '',
    esp_min: '', esp_max: '', fibra1: '', fibra2: '', fibra3: '', media: '',
  }));
}

function horaAtual() {
  const now = new Date();
  return now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export default function FolhaFormaoV2({ registros, onChange, readOnly = false, celulasEditadas = [], onCelulaEditada }) {
  const rows = (registros && registros.length > 0) ? registros : initRegistros();

  const calcMedia = (fibra1, fibra2, fibra3) => {
    const vals = [fibra1, fibra2, fibra3]
      .map(v => parseFloat(String(v ?? '').replace(',', '.')))
      .filter(v => !isNaN(v));
    if (vals.length === 0) return null;
    return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2);
  };

  const update = (idx, field, val) => {
    const updated = rows.map((r, i) => {
      if (i !== idx) return r;
      const novaHora = (!r.hora && val !== '') ? horaAtual() : r.hora;
      const newRow = { ...r, hora: novaHora, [field]: val };
      newRow.media = calcMedia(newRow.fibra1, newRow.fibra2, newRow.fibra3);
      return newRow;
    });
    onChange(updated);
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
      <table className="border-collapse text-xs" style={{ minWidth: '700px', width: '100%', tableLayout: 'fixed' }}>
        <colgroup>
          <col style={{ width: '52px' }} />
          <col style={{ width: '110px' }} />
          <col style={{ width: '70px' }} />
          <col style={{ width: '60px' }} />
          <col style={{ width: '58px' }} />
          <col style={{ width: '58px' }} />
          <col style={{ width: '60px' }} />
          <col style={{ width: '60px' }} />
          <col style={{ width: '60px' }} />
          <col style={{ width: '60px' }} />
        </colgroup>
        <thead>
          <tr className="bg-slate-200">
            <th className="border border-slate-400 px-1 py-1 text-center" rowSpan={2}>Horas</th>
            <th className="border border-slate-400 px-1 py-1 text-center" rowSpan={2}>Produto</th>
            <th className="border border-slate-400 px-1 py-1 text-center" rowSpan={2}>Pedido</th>
            <th className="border border-slate-400 px-1 py-1 text-center leading-tight" rowSpan={2}>Nº<br/>Prensa</th>
            <th className="border border-slate-400 px-1 py-1 text-center leading-tight" rowSpan={2}>Esp.<br/>Mín.</th>
            <th className="border border-slate-400 px-1 py-1 text-center leading-tight" rowSpan={2}>Esp.<br/>Máx.</th>
            <th className="border border-slate-400 px-1 py-1 text-center bg-blue-100" colSpan={4}>% Fibras</th>
          </tr>
          <tr className="bg-slate-100">
            <th className="border border-slate-400 px-1 py-1 text-center leading-tight">Med.<br/>1</th>
            <th className="border border-slate-400 px-1 py-1 text-center leading-tight">Med.<br/>2</th>
            <th className="border border-slate-400 px-1 py-1 text-center leading-tight">Med.<br/>3</th>
            <th className="border border-slate-400 px-1 py-1 text-center">Média</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
              <td className="border border-slate-400 text-center font-medium py-0.5 text-xs truncate px-0.5">
                {row.hora || <span className="text-slate-300 text-[10px]">auto</span>}
              </td>
              <td className="border border-slate-400 p-0 overflow-hidden">{inp(idx, 'produto', true)}</td>
              <td className="border border-slate-400 p-0 overflow-hidden">{inp(idx, 'pedido', true)}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'n_prensa')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'esp_min')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'esp_max')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'fibra1')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'fibra2')}</td>
              <td className="border border-slate-400 p-0">{inp(idx, 'fibra3')}</td>
              <td className="border border-slate-400 text-center font-bold py-0.5 text-xs bg-yellow-50">
                {(() => {
                  const vals = [row.fibra1, row.fibra2, row.fibra3]
                    .map(v => parseFloat(String(v ?? '').replace(',', '.')))
                    .filter(v => !isNaN(v));
                  if (vals.length === 0) return <span className="text-slate-300">—</span>;
                  return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2);
                })()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}