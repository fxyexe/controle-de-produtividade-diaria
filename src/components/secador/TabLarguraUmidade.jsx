import React, { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';

// 20 pontos: 01-10 = LARGURA, 11-20 = UMIDADE (mesmos campos lamina_01..lamina_20)
const LARGURA_KEYS = Array.from({ length: 10 }, (_, i) => `lamina_${String(i + 1).padStart(2, '0')}`);
const UMIDADE_KEYS = Array.from({ length: 10 }, (_, i) => `lamina_${String(i + 11).padStart(2, '0')}`);
const TODAS = [...LARGURA_KEYS, ...UMIDADE_KEYS];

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

export default function TabLarguraUmidade({ linhas, registros = [], onUpdate, onAddLinha, bloqueado }) {
    const modoTablet = typeof localStorage !== 'undefined' && localStorage.getItem('modoTablet') === 'true';

    return (
        <div className={modoTablet ? 'px-1 py-2' : 'px-4 py-4'}>
            <div className={`flex items-center justify-between mb-3 ${modoTablet ? 'mx-1' : ''}`}>
                <div>
                    <p className="text-[10px] text-slate-500">10 pontos de largura · 10 pontos de umidade</p>
                    <h2 className="text-base font-bold text-slate-800">CONFERÊNCIA LARGURA / UMIDADE</h2>
                </div>
                {!bloqueado && (
                    <button onClick={onAddLinha} style={{ minHeight: 'unset', minWidth: 'unset' }}
                        className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold h-8">
                        <Plus className="w-3.5 h-3.5" /> Linha
                    </button>
                )}
            </div>
            <div className={modoTablet ? 'bg-white overflow-x-auto' : 'rounded-xl border border-slate-300 bg-white'} style={modoTablet ? {} : { overflow: 'auto', maxHeight: 'calc(100vh - 300px)' }}>
                <table className="text-xs border-collapse w-full" style={{ minWidth: '1100px' }}>
                    <colgroup>
                        <col style={{ width: '50px' }} />
                        <col style={{ width: '55px' }} />
                        {TODAS.map((_, i) => <col key={i} style={{ width: '46px' }} />)}
                    </colgroup>
                    <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
                        <tr className="bg-slate-100 text-[10px]">
                            <th rowSpan={2} className="px-1 py-2 text-center text-slate-700 border border-slate-300 whitespace-nowrap sticky left-0 z-20 bg-white shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">HORA</th>
                            <th rowSpan={2} className="px-2 py-2 text-center text-slate-500 border border-slate-300 whitespace-nowrap text-[10px] sticky left-[50px] z-20 bg-white shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">DATA</th>
                            <th colSpan={10} className="px-2 py-1 text-center border border-slate-300 text-blue-700 bg-blue-50 font-bold whitespace-nowrap">10 PONTOS DE LARGURA</th>
                            <th colSpan={10} className="px-2 py-1 text-center border border-slate-300 text-amber-700 bg-amber-50 font-bold whitespace-nowrap">10 PONTOS DE UMIDADE</th>
                        </tr>
                        <tr className="bg-slate-100 text-[10px]">
                            {LARGURA_KEYS.map((_, i) => (
                                <th key={`l${i}`} className="px-1 py-2 text-center border border-slate-300 text-blue-700 bg-blue-50 whitespace-nowrap">
                                    LARGURA {String(i + 1).padStart(2, '0')}
                                </th>
                            ))}
                            {UMIDADE_KEYS.map((_, i) => (
                                <th key={`u${i}`} className="px-1 py-2 text-center border border-slate-300 text-amber-700 bg-amber-50 whitespace-nowrap">
                                    UMIDADE {String(i + 11).padStart(2, '0')}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {linhas.map((linha, idx) => {
                            const horaRegistro = linha.hora || (registros[idx]?.hora) || '—';
                            const dataRegistro = linha.data_registro || (registros[idx]?.data_registro) || '—';
                            return (
                                <tr key={idx} className={`${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'} hover:bg-blue-50`}>
                                    <td className="px-1 py-1 text-center font-mono text-slate-700 border border-slate-200 whitespace-nowrap font-semibold sticky left-0 z-10 bg-white shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">{horaRegistro}</td>
                                    <td className="px-2 py-1 text-center text-slate-400 border border-slate-200 whitespace-nowrap text-[10px] sticky left-[50px] z-10 bg-white shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">{dataRegistro}</td>
                                    {LARGURA_KEYS.map(campo => (
                                        <td key={campo} className="border border-slate-200 p-0 bg-blue-50/30">
                                            <NumCell value={linha[campo]} onChange={v => onUpdate(idx, campo, v)} disabled={bloqueado} />
                                        </td>
                                    ))}
                                    {UMIDADE_KEYS.map(campo => (
                                        <td key={campo} className="border border-slate-200 p-0 bg-amber-50/30">
                                            <NumCell value={linha[campo]} onChange={v => onUpdate(idx, campo, v)} disabled={bloqueado} />
                                        </td>
                                    ))}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            <p className="text-xs text-slate-400 mt-2">* LARGURA 01–10 e UMIDADE 11–20 compartilham os mesmos pontos da aba Conf. Lâminas.</p>
        </div>
    );
}