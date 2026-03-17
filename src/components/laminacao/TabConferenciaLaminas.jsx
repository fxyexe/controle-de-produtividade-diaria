import React, { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';

const CAB1 = Array.from({ length: 6 }, (_, i) => `cab1_p${i + 1}`);
const CAB2 = Array.from({ length: 6 }, (_, i) => `cab2_p${i + 1}`);
const LARG1 = Array.from({ length: 8 }, (_, i) => `larg1_p${i + 1}`);
const LARG2 = Array.from({ length: 8 }, (_, i) => `larg2_p${i + 1}`);

function criarLinhaVazia(hora, data_registro) {
    const obj = { contrato: 'N/D', hora: hora || '', data_registro: data_registro || '' };
    [...CAB1, ...CAB2, ...LARG1, ...LARG2].forEach(k => { obj[k] = 0; });
    return obj;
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

function calcStats(linha, keys) {
    const vals = keys.map(k => parseFloat(linha[k]) || 0).filter(v => v > 0);
    if (vals.length === 0) return { media: '—', min: '—', max: '—' };
    const media = (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2);
    return { media, min: Math.min(...vals).toFixed(2), max: Math.max(...vals).toFixed(2) };
}

export default function TabConferenciaLaminas({ linhas, onUpdate, onAddLinha, bloqueado }) {
    return (
        <div className="p-3">
            <div className="flex items-center justify-between mb-3">
                <div>
                    <h2 className="text-base font-bold text-green-400">Conferência de Variação da Lâmina</h2>
                    <p className="text-xs text-slate-400">RQ-04 · Revisão: 05</p>
                </div>
                {!bloqueado && (
                    <button onClick={onAddLinha} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-1 px-3 py-2 bg-green-600 hover:bg-green-700 rounded-lg text-xs font-semibold">
                        <Plus className="w-3.5 h-3.5" /> Linha
                    </button>
                )}
            </div>
            <div className="overflow-x-auto rounded-xl">
                <table className="text-xs border-collapse w-full" style={{ minWidth: '1600px' }}>
                    <thead>
                        <tr className="bg-slate-700">
                            {/* HORA + DATA + CONTRATO */}
                            <th rowSpan={2} className="px-2 py-2 text-center text-slate-300 border border-slate-600 sticky left-0 bg-slate-700 z-10 min-w-[70px]">HORA</th>
                            <th rowSpan={2} className="px-2 py-2 text-center text-slate-300 border border-slate-600 min-w-[60px]">DATA</th>
                            <th rowSpan={2} className="px-2 py-2 text-center text-slate-300 border border-slate-600 min-w-[90px]">CONTRATO</th>
                            {/* Grupos */}
                            <th colSpan={6} className="px-2 py-1 text-center bg-green-900/50 border border-slate-600 text-green-300">1ª ESPESSURA — 6 PONTOS CABECEIRA</th>
                            <th colSpan={6} className="px-2 py-1 text-center bg-teal-900/50 border border-slate-600 text-teal-300">2ª ESPESSURA — 6 PONTOS CABECEIRA</th>
                            <th colSpan={8} className="px-2 py-1 text-center bg-yellow-900/50 border border-slate-600 text-yellow-300">1ª LARGURA — 6 PONTOS LARGURA</th>
                            <th colSpan={8} className="px-2 py-1 text-center bg-pink-900/50 border border-slate-600 text-pink-300">2ª LARGURA — 6 PONTOS LARGURA</th>
                            {/* Resumos */}
                            <th colSpan={2} className="px-2 py-1 text-center bg-green-900/30 border border-slate-600 text-green-200">ESP. CAB1</th>
                            <th colSpan={2} className="px-2 py-1 text-center bg-teal-900/30 border border-slate-600 text-teal-200">ESP. CAB2</th>
                            <th colSpan={2} className="px-2 py-1 text-center bg-yellow-900/30 border border-slate-600 text-yellow-200">LARG 1</th>
                            <th colSpan={2} className="px-2 py-1 text-center bg-pink-900/30 border border-slate-600 text-pink-200">LARG 2</th>
                        </tr>
                        <tr className="bg-slate-700/60 text-[10px]">
                            {CAB1.map((_, i) => <th key={i} className="px-1 py-1 border border-slate-600 text-green-200 min-w-[46px]">P{i+1}</th>)}
                            {CAB2.map((_, i) => <th key={i} className="px-1 py-1 border border-slate-600 text-teal-200 min-w-[46px]">P{i+1}</th>)}
                            {LARG1.map((_, i) => <th key={i} className="px-1 py-1 border border-slate-600 text-yellow-200 min-w-[46px]">P{i+1}</th>)}
                            {LARG2.map((_, i) => <th key={i} className="px-1 py-1 border border-slate-600 text-pink-200 min-w-[46px]">P{i+1}</th>)}
                            <th className="px-1 py-1 border border-slate-600 text-green-200">MÍN</th>
                            <th className="px-1 py-1 border border-slate-600 text-green-200">MÁX</th>
                            <th className="px-1 py-1 border border-slate-600 text-teal-200">MÍN</th>
                            <th className="px-1 py-1 border border-slate-600 text-teal-200">MÁX</th>
                            <th className="px-1 py-1 border border-slate-600 text-yellow-200">MÍN</th>
                            <th className="px-1 py-1 border border-slate-600 text-yellow-200">MÁX</th>
                            <th className="px-1 py-1 border border-slate-600 text-pink-200">MÍN</th>
                            <th className="px-1 py-1 border border-slate-600 text-pink-200">MÁX</th>
                        </tr>
                    </thead>
                    <tbody>
                        {linhas.map((linha, idx) => {
                            const statsCab1 = calcStats(linha, CAB1);
                            const statsCab2 = calcStats(linha, CAB2);
                            const statsLarg1 = calcStats(linha, LARG1);
                            const statsLarg2 = calcStats(linha, LARG2);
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
                                    {/* CAB1 */}
                                    {CAB1.map(campo => {
                                        const val = parseFloat(linha[campo]) || 0;
                                        const media = parseFloat(statsCab1.media) || 0;
                                        const alerta = val > 0 && media > 0 && Math.abs(val - media) > 0.5;
                                        return (
                                            <td key={campo} className={`border border-slate-700 p-0 ${alerta ? 'bg-red-900/30' : ''}`}>
                                                <NumCell value={linha[campo]} onChange={v => onUpdate(idx, campo, v)} disabled={bloqueado} />
                                            </td>
                                        );
                                    })}
                                    {/* CAB2 */}
                                    {CAB2.map(campo => {
                                        const val = parseFloat(linha[campo]) || 0;
                                        const media = parseFloat(statsCab2.media) || 0;
                                        const alerta = val > 0 && media > 0 && Math.abs(val - media) > 0.5;
                                        return (
                                            <td key={campo} className={`border border-slate-700 p-0 ${alerta ? 'bg-red-900/30' : ''}`}>
                                                <NumCell value={linha[campo]} onChange={v => onUpdate(idx, campo, v)} disabled={bloqueado} />
                                            </td>
                                        );
                                    })}
                                    {/* LARG1 */}
                                    {LARG1.map(campo => {
                                        const val = parseFloat(linha[campo]) || 0;
                                        const media = parseFloat(statsLarg1.media) || 0;
                                        const alerta = val > 0 && media > 0 && Math.abs(val - media) > 0.5;
                                        return (
                                            <td key={campo} className={`border border-slate-700 p-0 ${alerta ? 'bg-red-900/30' : ''}`}>
                                                <NumCell value={linha[campo]} onChange={v => onUpdate(idx, campo, v)} disabled={bloqueado} />
                                            </td>
                                        );
                                    })}
                                    {/* LARG2 */}
                                    {LARG2.map(campo => {
                                        const val = parseFloat(linha[campo]) || 0;
                                        const media = parseFloat(statsLarg2.media) || 0;
                                        const alerta = val > 0 && media > 0 && Math.abs(val - media) > 0.5;
                                        return (
                                            <td key={campo} className={`border border-slate-700 p-0 ${alerta ? 'bg-red-900/30' : ''}`}>
                                                <NumCell value={linha[campo]} onChange={v => onUpdate(idx, campo, v)} disabled={bloqueado} />
                                            </td>
                                        );
                                    })}
                                    {/* Resumos */}
                                    <td className="border border-slate-700 text-center font-bold text-green-300 px-1">{statsCab1.min}</td>
                                    <td className="border border-slate-700 text-center font-bold text-green-300 px-1">{statsCab1.max}</td>
                                    <td className="border border-slate-700 text-center font-bold text-teal-300 px-1">{statsCab2.min}</td>
                                    <td className="border border-slate-700 text-center font-bold text-teal-300 px-1">{statsCab2.max}</td>
                                    <td className="border border-slate-700 text-center font-bold text-yellow-300 px-1">{statsLarg1.min}</td>
                                    <td className="border border-slate-700 text-center font-bold text-yellow-300 px-1">{statsLarg1.max}</td>
                                    <td className="border border-slate-700 text-center font-bold text-pink-300 px-1">{statsLarg2.min}</td>
                                    <td className="border border-slate-700 text-center font-bold text-pink-300 px-1">{statsLarg2.max}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            <p className="text-xs text-slate-500 mt-2">* Células em vermelho indicam variação &gt; 0,5mm em relação à média do grupo.</p>
        </div>
    );
}