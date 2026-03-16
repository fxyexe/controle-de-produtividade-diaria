import React, { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';

const LAMINAS = Array.from({ length: 20 }, (_, i) => `lamina_${String(i + 1).padStart(2, '0')}`);

function NumCell({ value, onChange, disabled }) {
    const [local, setLocal] = useState(value ?? 0);
    useEffect(() => { setLocal(value ?? 0); }, [value]);
    return (
        <input
            type="number"
            step="0.01"
            value={local}
            onChange={e => setLocal(e.target.value)}
            onBlur={e => { const v = parseFloat(e.target.value) || 0; onChange(v); }}
            disabled={disabled}
            className="w-full bg-transparent text-center text-xs px-0.5 py-1 focus:outline-none focus:bg-slate-700 text-white min-w-[44px]"
            style={{ minHeight: 'unset', minWidth: 'unset' }}
        />
    );
}

export default function TabConferenciaLaminas({ linhas, onUpdate, onAddLinha, bloqueado }) {
    const calcMedia = (linha) => {
        const vals = LAMINAS.map(k => parseFloat(linha[k]) || 0).filter(v => v > 0);
        if (vals.length === 0) return 0;
        return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2);
    };

    return (
        <div className="p-3">
            <div className="flex items-center justify-between mb-3">
                <div>
                    <h2 className="text-base font-bold text-green-400">Conferência de Variação da Lâmina</h2>
                    <p className="text-xs text-slate-400">RQ-04 · Revisão: 05</p>
                </div>
                {!bloqueado && (
                    <button onClick={onAddLinha} className="flex items-center gap-1 px-3 py-2 bg-green-600 hover:bg-green-700 rounded-lg text-xs font-semibold">
                        <Plus className="w-3.5 h-3.5" /> Linha
                    </button>
                )}
            </div>
            <div className="overflow-x-auto rounded-xl">
                <table className="text-xs border-collapse w-full" style={{ minWidth: '1400px' }}>
                    <thead>
                        <tr className="bg-slate-700">
                            <th className="px-2 py-2 text-center text-slate-300 border border-slate-600 sticky left-0 bg-slate-700 z-10 min-w-[70px]">HORA</th>
                            <th className="px-2 py-2 text-center text-slate-300 border border-slate-600 min-w-[60px]">DATA</th>
                            <th className="px-3 py-2 text-left text-slate-300 border border-slate-600 min-w-[90px]">CONTRATO</th>
                            {LAMINAS.map((_, i) => (
                                <th key={i} className="px-1 py-2 text-center border border-slate-600 text-green-300 min-w-[50px]">
                                    L{String(i + 1).padStart(2, '0')}
                                </th>
                            ))}
                            <th className="px-2 py-2 text-center border border-slate-600 text-yellow-300 min-w-[60px]">MÉDIA</th>
                        </tr>
                    </thead>
                    <tbody>
                        {linhas.map((linha, idx) => {
                            const media = parseFloat(calcMedia(linha));
                            return (
                                <tr key={idx} className={`${idx % 2 === 0 ? 'bg-slate-800' : 'bg-slate-800/50'} hover:bg-slate-700/40`}>
                                    {/* HORA */}
                                    <td className="border border-slate-700 px-2 py-1 text-center font-mono text-green-300 font-semibold sticky left-0 bg-inherit z-10 whitespace-nowrap">
                                        {linha.hora || '—'}
                                    </td>
                                    {/* DATA */}
                                    <td className="border border-slate-700 px-2 py-1 text-center text-slate-400 text-[10px] whitespace-nowrap">
                                        {linha.data_registro || '—'}
                                    </td>
                                    {/* CONTRATO */}
                                    <td className="border border-slate-700 p-0">
                                        <input
                                            type="text"
                                            value={linha.contrato || 'N/D'}
                                            onChange={e => onUpdate(idx, 'contrato', e.target.value)}
                                            disabled={bloqueado}
                                            className="w-full bg-transparent text-white text-xs px-2 py-1 focus:outline-none focus:bg-slate-700"
                                            style={{ minHeight: 'unset', minWidth: 'unset' }}
                                        />
                                    </td>
                                    {LAMINAS.map(campo => {
                                        const val = parseFloat(linha[campo]) || 0;
                                        const desvio = media > 0 ? Math.abs(val - media) : 0;
                                        const alerta = val > 0 && desvio > 0.5;
                                        return (
                                            <td key={campo} className={`border border-slate-700 p-0 ${alerta ? 'bg-red-900/30' : ''}`}>
                                                <NumCell value={linha[campo]} onChange={v => onUpdate(idx, campo, v)} disabled={bloqueado} />
                                            </td>
                                        );
                                    })}
                                    <td className="border border-slate-700 text-center font-bold text-yellow-300 px-2">
                                        {calcMedia(linha)}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            <p className="text-xs text-slate-500 mt-2">* Células em vermelho indicam variação &gt; 0,5mm em relação à média da linha.</p>
        </div>
    );
}