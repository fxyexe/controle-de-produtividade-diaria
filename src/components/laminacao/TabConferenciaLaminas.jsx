import React, { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';
import DropdownEditavel from '@/components/laminacao/DropdownEditavel';

const LAMINAS = Array.from({ length: 20 }, (_, i) => `lamina_${String(i + 1).padStart(2, '0')}`);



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
    const [focused, setFocused] = useState(false);
    useEffect(() => { if (!focused) setLocal(value ?? 0); }, [value, focused]);
    return (
        <input
            type="number"
            step="0.01"
            value={focused && local === 0 ? '' : local}
            onChange={e => setLocal(e.target.value === '' ? 0 : parseFloat(e.target.value) || 0)}
            onFocus={e => { setFocused(true); if (parseFloat(e.target.value) === 0) setLocal(0); e.target.select(); }}
            onBlur={e => { setFocused(false); const v = parseFloat(e.target.value) || 0; setLocal(v); onChange(v); }}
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
                    <p className="text-[10px] text-slate-400">RQ - 04 · Revisão: 05</p>
                    <h2 className="text-base font-bold text-green-400">CONFERÊNCIA DE VARIAÇÃO DA LÂMINA</h2>
                </div>
                {!bloqueado && (
                    <button onClick={onAddLinha} style={{ minHeight: 'unset', minWidth: 'unset' }}
                        className="flex items-center gap-1 px-3 py-2 bg-green-600 hover:bg-green-700 rounded-lg text-xs font-semibold">
                        <Plus className="w-3.5 h-3.5" /> Linha
                    </button>
                )}
            </div>
            <div className="overflow-x-auto rounded-xl">
                <table className="text-xs border-collapse w-full" style={{ minWidth: '1750px' }}>
                    <colgroup>
                        <col style={{ width: '50px' }} />
                        <col style={{ width: '80px' }} />
                        <col style={{ width: '70px' }} />
                        <col style={{ width: '90px' }} />
                        <col style={{ width: '90px' }} />
                        {LAMINAS.map((_, i) => <col key={i} style={{ width: '44px' }} />)}
                        <col style={{ width: '52px' }} />
                        <col style={{ width: '70px' }} />
                        <col style={{ width: '70px' }} />
                        <col style={{ width: '70px' }} />
                    </colgroup>
                    <thead>
                        <tr className="bg-slate-700 text-[10px]">
                            <th className="px-1 py-2 text-center text-slate-300 border border-slate-600 whitespace-nowrap sticky left-0 z-20 bg-slate-900 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.3)]">HORA</th>
                            <th className="px-2 py-2 text-center text-slate-400 border border-slate-600 whitespace-nowrap text-[10px] sticky left-[50px] z-20 bg-slate-900 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.3)]">DATA</th>
                            <th className="px-2 py-2 text-center text-slate-300 border border-slate-600 min-w-[70px] sticky left-[130px] z-20 bg-slate-900">RESPONSÁVEL</th>
                            <th className="px-2 py-2 text-center text-slate-300 border border-slate-600 min-w-[90px]">MATERIAL</th>
                            <th className="px-2 py-2 text-center text-slate-300 border border-slate-600 min-w-[90px]">CONTRATO</th>
                            {LAMINAS.map((_, i) => (
                                <th key={i} className="px-1 py-2 text-center border border-slate-600 text-blue-200 min-w-[44px] bg-blue-900/30">
                                    LÂMINA {String(i + 1).padStart(2, '0')}
                                </th>
                            ))}
                            <th className="px-2 py-2 text-center bg-green-900/40 border border-slate-600 text-green-200 min-w-[52px]">Média</th>
                            <th className="px-2 py-2 text-center bg-yellow-900/40 border border-slate-600 text-yellow-200 min-w-[70px]">ESP FREQ</th>
                            <th className="px-2 py-2 text-center bg-yellow-900/40 border border-slate-600 text-yellow-200 min-w-[70px]">ESP MÍN</th>
                            <th className="px-2 py-2 text-center bg-yellow-900/40 border border-slate-600 text-yellow-200 min-w-[70px]">ESP MÁX</th>
                        </tr>
                    </thead>
                    <tbody>
                        {linhas.map((linha, idx) => {
                            const espVals = LAMINAS.map(k => parseFloat(linha[k]) || 0);
                            const pos = espVals.filter(v => v > 0);
                            const media = pos.length > 0 ? (pos.reduce((a, b) => a + b, 0) / pos.length).toFixed(2) : '—';
                            const larg = calcStats(pos);
                            const horaRegistro = linha.hora || (registros[idx]?.hora) || '—';
                            const dataRegistro = linha.data_registro || (registros[idx]?.data_registro) || '—';
                            return (
                                <tr key={idx} className={`${idx % 2 === 0 ? 'bg-green-900/20' : 'bg-green-900/10'} hover:bg-slate-700/40`}>
                                    <td className="px-1 py-1 text-center font-mono text-green-300 border border-slate-700 whitespace-nowrap font-semibold sticky left-0 z-10 bg-slate-900 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.3)]">{horaRegistro}</td>
                                    <td className="px-2 py-1 text-center text-slate-400 border border-slate-700 whitespace-nowrap text-[10px] sticky left-[50px] z-10 bg-slate-900 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.3)]">{dataRegistro}</td>
                                    <td className="border border-slate-700 p-0 relative overflow-visible sticky left-[130px] z-10 bg-slate-900">
                                        <DropdownEditavel
                                            value={linha.responsavel || ''}
                                            onChange={v => onUpdate(idx, 'responsavel', v)}
                                            disabled={bloqueado}
                                            tipo="resp"
                                        />
                                    </td>
                                    <td className="border border-slate-700 p-0 relative overflow-visible">
                                        <DropdownEditavel
                                            value={linha.material || ''}
                                            onChange={v => onUpdate(idx, 'material', v)}
                                            disabled={bloqueado}
                                            tipo="material"
                                        />
                                    </td>
                                    <td className="border border-slate-700 p-0">
                                        <input
                                            type="text"
                                            value={linha.contrato || 'N/D'}
                                            onChange={e => onUpdate(idx, 'contrato', e.target.value)}
                                            onFocus={e => { if (e.target.value === 'N/D') { onUpdate(idx, 'contrato', ''); e.target.value = ''; } e.target.select(); }}
                                            disabled={bloqueado}
                                            className="w-full bg-transparent text-white text-xs px-2 py-1 focus:outline-none focus:bg-slate-700"
                                            style={{ minHeight: 'unset', minWidth: 'unset' }}
                                        />
                                    </td>
                                    {LAMINAS.map(campo => (
                                        <td key={campo} className="border border-slate-700 p-0 bg-green-900/30">
                                            <NumCell value={linha[campo]} onChange={v => onUpdate(idx, campo, v)} disabled={bloqueado} />
                                        </td>
                                    ))}
                                    <td className="border border-slate-700 text-center font-bold text-green-300 px-2 bg-green-900/40">{media}</td>
                                    <td className="border border-slate-700 text-center font-bold text-yellow-300 px-2 bg-yellow-900/30">{larg.freq}</td>
                                    <td className="border border-slate-700 text-center font-bold text-yellow-300 px-2 bg-yellow-900/30">{larg.min}</td>
                                    <td className="border border-slate-700 text-center font-bold text-yellow-300 px-2 bg-yellow-900/30">{larg.max}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            <p className="text-xs text-slate-500 mt-2">* Média calculada automaticamente dos valores preenchidos. LARG FREQ/MÍN/MÁX calculados dos pontos da aba principal.</p>
        </div>
    );
}