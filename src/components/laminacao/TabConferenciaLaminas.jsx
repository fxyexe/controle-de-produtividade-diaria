import React, { useState, useEffect, useRef } from 'react';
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
            className="w-full bg-transparent text-center text-xs px-0.5 py-1 focus:outline-none focus:bg-blue-50 text-slate-700"
            style={{ minHeight: 'unset', minWidth: 'unset' }}
        />
    );
}


export default function TabConferenciaLaminas({ linhas, registros = [], onUpdate, onAddLinha, bloqueado }) {
    const containerRef = useRef(null);
    const [scale, setScale] = useState(1);
    const modoTablet = typeof localStorage !== 'undefined' && localStorage.getItem('modoTablet') === 'true';
    
    useEffect(() => {
        if (!modoTablet) { setScale(1); return; }
        function calcScale() {
            const sidebarW = localStorage.getItem('sidebarColapsada') === 'true' ? 56 : 256;
            const vw = window.innerWidth - sidebarW;
            setScale(Math.min(1, vw / 1750));
        }
        calcScale();
        window.addEventListener('resize', calcScale);
        const ro = new ResizeObserver(calcScale);
        ro.observe(document.body);
        return () => { window.removeEventListener('resize', calcScale); ro.disconnect(); };
    }, [modoTablet]);
    
    return (
        <div className={modoTablet ? '' : 'px-4 py-4'} ref={containerRef} style={modoTablet ? { margin: 0, padding: 0 } : {}}>
            <div className={`flex items-center justify-between mb-3 ${modoTablet ? 'mx-1' : ''}`}>
                <div>
                    <p className="text-[10px] text-slate-500">RQ - 04 · Revisão: 05</p>
                    <h2 className="text-base font-bold text-slate-800">CONFERÊNCIA DE VARIAÇÃO DA LÂMINA</h2>
                </div>
                {!bloqueado && (
                    <button onClick={onAddLinha} style={{ minHeight: 'unset', minWidth: 'unset' }}
                        className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold h-8">
                        <Plus className="w-3.5 h-3.5" /> Linha
                    </button>
                )}
            </div>
            <div className={modoTablet ? 'bg-white' : 'rounded-xl border border-slate-300 bg-white'} style={{ overflowX: modoTablet ? 'hidden' : 'auto' }}>
                <div style={modoTablet ? { transform: `scale(${scale})`, transformOrigin: 'top left', width: '1750px', marginBottom: '4px' } : {}}>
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
                        <tr className="bg-slate-100 text-[10px]">
                            <th className="px-1 py-2 text-center text-slate-700 border border-slate-300 whitespace-nowrap sticky left-0 z-20 bg-white shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">HORA</th>
                            <th className="px-2 py-2 text-center text-slate-500 border border-slate-300 whitespace-nowrap text-[10px] sticky left-[50px] z-20 bg-white shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">DATA</th>
                            <th className="px-2 py-2 text-center text-slate-700 border border-slate-300 min-w-[70px] sticky left-[130px] z-20 bg-white">RESPONSÁVEL</th>
                            <th className="px-2 py-2 text-center text-slate-700 border border-slate-300 min-w-[90px]">MATERIAL</th>
                            <th className="px-2 py-2 text-center text-slate-700 border border-slate-300 min-w-[90px]">CONTRATO</th>
                            {LAMINAS.map((_, i) => (
                                <th key={i} className="px-1 py-2 text-center border border-slate-300 text-blue-700 min-w-[44px] bg-blue-50">
                                    LÂMINA {String(i + 1).padStart(2, '0')}
                                </th>
                            ))}
                            <th className="px-2 py-2 text-center bg-green-50 border border-slate-300 text-green-700 min-w-[52px]">Média</th>
                            <th className="px-2 py-2 text-center bg-amber-50 border border-slate-300 text-amber-700 min-w-[70px]">ESP FREQ</th>
                            <th className="px-2 py-2 text-center bg-amber-50 border border-slate-300 text-amber-700 min-w-[70px]">ESP MÍN</th>
                            <th className="px-2 py-2 text-center bg-amber-50 border border-slate-300 text-amber-700 min-w-[70px]">ESP MÁX</th>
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
                                <tr key={idx} className={`${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'} hover:bg-blue-50`}>
                                    <td className="px-1 py-1 text-center font-mono text-slate-700 border border-slate-200 whitespace-nowrap font-semibold sticky left-0 z-10 bg-white shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">{horaRegistro}</td>
                                    <td className="px-2 py-1 text-center text-slate-400 border border-slate-200 whitespace-nowrap text-[10px] sticky left-[50px] z-10 bg-white shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">{dataRegistro}</td>
                                    <td className="border border-slate-200 p-0 relative overflow-visible sticky left-[130px] z-10 bg-white">
                                        <DropdownEditavel
                                            value={linha.responsavel || ''}
                                            onChange={v => onUpdate(idx, 'responsavel', v)}
                                            disabled={bloqueado}
                                            tipo="resp"
                                        />
                                    </td>
                                    <td className="border border-slate-200 p-0 relative overflow-visible">
                                        <DropdownEditavel
                                            value={linha.material || ''}
                                            onChange={v => onUpdate(idx, 'material', v)}
                                            disabled={bloqueado}
                                            tipo="material"
                                        />
                                    </td>
                                    <td className="border border-slate-200 p-0">
                                        <input
                                            type="text"
                                            value={linha.contrato || 'N/D'}
                                            onChange={e => onUpdate(idx, 'contrato', e.target.value)}
                                            onFocus={e => { if (e.target.value === 'N/D') { onUpdate(idx, 'contrato', ''); e.target.value = ''; } e.target.select(); }}
                                            disabled={bloqueado}
                                            className="w-full bg-transparent text-slate-700 text-xs px-2 py-1 focus:outline-none focus:bg-blue-50"
                                            style={{ minHeight: 'unset', minWidth: 'unset' }}
                                        />
                                    </td>
                                    {LAMINAS.map(campo => (
                                        <td key={campo} className="border border-slate-200 p-0 bg-blue-50/30">
                                            <NumCell value={linha[campo]} onChange={v => onUpdate(idx, campo, v)} disabled={bloqueado} />
                                        </td>
                                    ))}
                                    <td className="border border-slate-200 text-center font-bold text-green-700 px-2 bg-green-50">{media}</td>
                                    <td className="border border-slate-200 text-center font-bold text-amber-700 px-2 bg-amber-50">{larg.freq}</td>
                                    <td className="border border-slate-200 text-center font-bold text-amber-700 px-2 bg-amber-50">{larg.min}</td>
                                    <td className="border border-slate-200 text-center font-bold text-amber-700 px-2 bg-amber-50">{larg.max}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                </div>
            </div>
            <p className="text-xs text-slate-400 mt-2">* Média calculada automaticamente dos valores preenchidos. LARG FREQ/MÍN/MÁX calculados dos pontos da aba principal.</p>
        </div>
    );
}