import React, { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';

const LAMINAS = Array.from({ length: 20 }, (_, i) => `lamina_${String(i + 1).padStart(2, '0')}`);

const LARG_CAMPOS = [
    'larg1_p1','larg1_p2','larg1_p3','larg1_p4','larg1_p5','larg1_p6','larg1_p7','larg1_p8',
    'larg2_p1','larg2_p2','larg2_p3','larg2_p4','larg2_p5','larg2_p6','larg2_p7','larg2_p8',
];

function calcStats(vals) {
    const pos = vals.filter(v => v > 0);
    if (pos.length === 0) return { freq: '—', min: '—', max: '—' };
    const contagem = {};
    pos.forEach(v => { const k = v.toFixed(2); contagem[k] = (contagem[k] || 0) + 1; });
    const freq = Object.entries(contagem).sort((a, b) => b[1] - a[1])[0][0];
    return {
        freq: parseFloat(freq).toFixed(2),
        min: Math.min(...pos).toFixed(2),
        max: Math.max(...pos).toFixed(2),
    };
}

function fmtVal(v) {
    return (v != null && v > 0) ? Number(v).toFixed(2) : '—';
}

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
            className="w-full bg-transparent text-center text-xs px-0.5 py-1 focus:outline-none focus:bg-slate-700 text-white"
            style={{ minHeight: 'unset', minWidth: 'unset' }}
        />
    );
}

export default function TabConferenciaLaminas({ linhas, registros = [], onUpdate, onAddLinha, bloqueado }) {
    return (
        <div className="p-3">
            <div className="flex items-center justify-between mb-3">
                <div>
                    <h2 className="text-base font-bold text-green-400">Conferência de Variação da Lâmina</h2>
                    <p className="text-xs text-slate-400">RQ-04 · Revisão: 05</p>
                </div>
                {!bloqueado && (
                    <button onClick={onAddLinha} style={{ minHeight: 'unset', minWidth: 'unset' }}
                        className="flex items-center gap-1 px-3 py-2 bg-green-600 hover:bg-green-700 rounded-lg text-xs font-semibold">
                        <Plus className="w-3.5 h-3.5" /> Linha
                    </button>
                )}
            </div>
            <div className="overflow-x-auto rounded-xl">
                <table className="text-xs border-collapse w-full" style={{ minWidth: '1200px' }}>
                    <thead>
                        <tr className="bg-slate-700">
                            <th rowSpan={2} className="px-2 py-2 text-center text-slate-300 border border-slate-600 sticky left-0 bg-slate-700 z-10 min-w-[70px]">HORA</th>
                            <th rowSpan={2} className="px-2 py-2 text-center text-slate-300 border border-slate-600 min-w-[60px]">DATA</th>
                            <th rowSpan={2} className="px-2 py-2 text-center text-slate-300 border border-slate-600 min-w-[90px]">CONTRATO</th>
                            <th colSpan={20} className="px-2 py-1 text-center bg-blue-900/40 border border-slate-600 text-blue-200">ESPESSURA — 20 LÂMINAS</th>
                            <th colSpan={3} className="px-2 py-1 text-center bg-purple-900/40 border border-slate-600 text-purple-200">ESPESSURA</th>
                            <th colSpan={3} className="px-2 py-1 text-center bg-yellow-900/40 border border-slate-600 text-yellow-200">LARGURA</th>
                        </tr>
                        <tr className="bg-slate-700/60 text-[10px]">
                            {LAMINAS.map((_, i) => (
                                <th key={i} className="px-1 py-1 text-center border border-slate-600 text-blue-200 min-w-[46px]">
                                    {String(i + 1).padStart(2, '0')}
                                </th>
                            ))}
                            <th className="px-2 py-1 text-center bg-purple-900/20 border border-slate-600 text-purple-200 min-w-[52px]">FREQ</th>
                            <th className="px-2 py-1 text-center bg-purple-900/20 border border-slate-600 text-purple-200 min-w-[52px]">MÍN</th>
                            <th className="px-2 py-1 text-center bg-purple-900/20 border border-slate-600 text-purple-200 min-w-[52px]">MÁX</th>
                            <th className="px-2 py-1 text-center bg-yellow-900/20 border border-slate-600 text-yellow-200 min-w-[52px]">FREQ</th>
                            <th className="px-2 py-1 text-center bg-yellow-900/20 border border-slate-600 text-yellow-200 min-w-[52px]">MÍN</th>
                            <th className="px-2 py-1 text-center bg-yellow-900/20 border border-slate-600 text-yellow-200 min-w-[52px]">MÁX</th>
                        </tr>
                    </thead>
                    <tbody>
                        {linhas.map((linha, idx) => {
                            // Busca o registro da hora correspondente no Controle Principal
                            const regHora = registros.find(r => r.hora === linha.hora) || {};
                            // ESPESSURA: esp_freq/min/max do Controle Principal
                            const espFreq = fmtVal(regHora.esp_freq);
                            const espMin  = fmtVal(regHora.esp_minima);
                            const espMax  = fmtVal(regHora.esp_maxima);
                            // LARGURA: larg_freq/min/max do Controle Principal
                            const largFreq = fmtVal(regHora.larg_freq);
                            const largMin  = fmtVal(regHora.larg_minima);
                            const largMax  = fmtVal(regHora.larg_maxima);
                            return (
                                <tr key={idx} className={`${idx % 2 === 0 ? 'bg-slate-800' : 'bg-slate-800/50'} hover:bg-slate-700/40`}>
                                    <td className="border border-slate-700 px-2 py-1 text-center font-mono text-green-300 font-semibold sticky left-0 bg-inherit z-10 whitespace-nowrap">
                                        {linha.hora || '—'}
                                    </td>
                                    <td className="border border-slate-700 px-2 py-1 text-center text-slate-400 text-[10px] whitespace-nowrap">
                                        {linha.data_registro || '—'}
                                    </td>
                                    <td className="border border-slate-700 p-0">
                                        <input
                                            type="text"
                                            value={linha.contrato || ''}
                                            onChange={e => onUpdate(idx, 'contrato', e.target.value)}
                                            disabled={bloqueado}
                                            className="w-full bg-transparent text-white text-xs px-2 py-1 focus:outline-none focus:bg-slate-700"
                                            style={{ minHeight: 'unset', minWidth: 'unset' }}
                                        />
                                    </td>
                                    {LAMINAS.map(campo => (
                                        <td key={campo} className="border border-slate-700 p-0">
                                            <NumCell value={linha[campo]} onChange={v => onUpdate(idx, campo, v)} disabled={bloqueado} />
                                        </td>
                                    ))}
                                    {/* ESPESSURA FREQ/MÍN/MÁX — do Controle Principal */}
                                    <td className="border border-slate-700 text-center font-bold text-purple-300 px-2">{espFreq}</td>
                                    <td className="border border-slate-700 text-center font-bold text-cyan-300 px-2">{espMin}</td>
                                    <td className="border border-slate-700 text-center font-bold text-orange-300 px-2">{espMax}</td>
                                    {/* LARGURA FREQ/MÍN/MÁX — do Controle Principal */}
                                    <td className="border border-slate-700 text-center font-bold text-yellow-300 px-2 bg-yellow-900/10">{largFreq}</td>
                                    <td className="border border-slate-700 text-center font-bold text-yellow-200 px-2 bg-yellow-900/10">{largMin}</td>
                                    <td className="border border-slate-700 text-center font-bold text-yellow-200 px-2 bg-yellow-900/10">{largMax}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            <p className="text-xs text-slate-500 mt-2">* FREQ = valor mais frequente · MÍN e MÁX calculados automaticamente.</p>
        </div>
    );
}