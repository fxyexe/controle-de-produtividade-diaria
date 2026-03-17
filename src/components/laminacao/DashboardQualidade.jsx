import React, { useState } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList } from 'recharts';

const HORAS = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`);
const CORES_PIE = ['#a855f7', '#ec4899', '#3b82f6', '#f97316', '#22c55e', '#eab308', '#ef4444', '#06b6d4'];

/* ── Gauge SVG simples ── */
function Gauge({ value, min, max, label, color = '#3b82f6' }) {
    const safeMax = max > min ? max : min + 1;
    const pct = Math.min(1, Math.max(0, (value - min) / (safeMax - min)));
    const angle = -180 + pct * 180; // -180 (left) → 0 (right)
    const toRad = (deg) => (deg * Math.PI) / 180;
    const cx = 60, cy = 60, r = 46;

    // Arc background
    const arcStart = { x: cx + r * Math.cos(toRad(-180)), y: cy + r * Math.sin(toRad(-180)) };
    const arcEnd = { x: cx + r * Math.cos(toRad(0)), y: cy + r * Math.sin(toRad(0)) };

    // Arc filled
    const fillEnd = {
        x: cx + r * Math.cos(toRad(angle)),
        y: cy + r * Math.sin(toRad(angle))
    };
    const largeArc = pct > 0.5 ? 1 : 0;

    return (
        <div className="flex flex-col items-center">
            <p className="text-[10px] text-slate-400 uppercase tracking-wide mb-1 text-center">{label}</p>
            <svg width="120" height="70" viewBox="0 0 120 70">
                {/* BG arc */}
                <path
                    d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
                    fill="none" stroke="#334155" strokeWidth="10" strokeLinecap="round"
                />
                {/* Fill arc */}
                {pct > 0 && (
                    <path
                        d={`M ${cx - r} ${cy} A ${r} ${r} 0 ${largeArc} 1 ${fillEnd.x} ${fillEnd.y}`}
                        fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
                    />
                )}
                {/* Value */}
                <text x={cx} y={cy + 2} textAnchor="middle" fill="white" fontSize="16" fontWeight="bold">{value != null ? value : '—'}</text>
                {/* Min/Max labels */}
                <text x={cx - r + 2} y={cy + 16} textAnchor="middle" fill="#94a3b8" fontSize="8">{min}</text>
                <text x={cx + r - 2} y={cy + 16} textAnchor="middle" fill="#94a3b8" fontSize="8">{max}</text>
            </svg>
        </div>
    );
}

function calcFreqMinMax(vals) {
    const positivos = vals.filter(v => v > 0);
    if (positivos.length === 0) return { freq: 0, min: 0, max: 0 };
    const contagem = {};
    positivos.forEach(v => { contagem[v] = (contagem[v] || 0) + 1; });
    const freq = parseFloat(Object.entries(contagem).sort((a, b) => b[1] - a[1])[0][0]);
    return { freq, min: Math.min(...positivos), max: Math.max(...positivos) };
}

export default function DashboardQualidade({ folha, onClose }) {
    const horas = HORAS.filter(h => {
        const reg = folha.registros?.find(r => r.hora === h);
        return reg && (reg.esp_freq > 0 || reg.larg_freq > 0 || reg.temp_minima > 0);
    });

    const [horaIdx, setHoraIdx] = useState(horas.length > 0 ? 0 : -1);
    const horaAtual = horaIdx >= 0 ? horas[horaIdx] : null;
    const reg = horaAtual ? (folha.registros?.find(r => r.hora === horaAtual) || {}) : {};
    const confLamina = horaAtual ? (folha.conferencia_laminas?.find(l => l.hora === horaAtual) || {}) : {};

    // Calcular pontos de cabeceira e largura a partir da conf_lamina
    const cab1Vals = [1,2,3,4,5,6].map(i => parseFloat(confLamina[`cab1_p${i}`]) || 0);
    const larg1Vals = [1,2,3,4,5,6,7,8].map(i => parseFloat(confLamina[`larg1_p${i}`]) || 0);

    const espStats = calcFreqMinMax(cab1Vals);
    const larg1Stats = calcFreqMinMax(larg1Vals);

    // Distribuição de frequência de espessura (para barras e pizza)
    const cab1Positivos = cab1Vals.filter(v => v > 0);
    const freqMap = {};
    cab1Positivos.forEach(v => { const k = v.toFixed(1); freqMap[k] = (freqMap[k] || 0) + 1; });
    const total = cab1Positivos.length || 1;
    const barData = Object.entries(freqMap)
        .sort((a, b) => parseFloat(b[1]) - parseFloat(a[1]))
        .map(([val, cnt]) => ({
            val: `[${val}]`,
            pct: Math.round((cnt / total) * 100),
            cnt
        }));

    const pieData = barData.map(d => ({ name: d.val, value: d.pct }));

    // Pontos para o diagrama de placa
    const pontosCab = cab1Vals;
    const pontosLarg = larg1Vals;

    return (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-2 overflow-auto">
            <div className="w-full max-w-6xl bg-[#1a1030] rounded-2xl border border-purple-800/40 shadow-2xl overflow-hidden">

                {/* Header */}
                <div className="bg-[#120a24] px-6 py-3 flex items-center justify-between border-b border-purple-800/40">
                    <div>
                        <h2 className="text-lg font-black text-white tracking-widest uppercase">
                            Controle de Qualidade — Laminação
                        </h2>
                        <p className="text-xs text-purple-300">
                            {folha.data ? new Date(folha.data + 'T12:00:00').toLocaleDateString('pt-BR') : ''}
                            {folha.cliente ? ` · ${folha.cliente}` : ''}
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        {/* Seletor de hora */}
                        <div className="flex items-center gap-1 bg-[#2a1a44] rounded-lg px-2 py-1">
                            <button onClick={() => setHoraIdx(i => Math.max(0, i - 1))}
                                style={{ minHeight: 'unset', minWidth: 'unset' }}
                                disabled={horaIdx <= 0}
                                className="p-1 text-purple-300 hover:text-white disabled:opacity-30">
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <span className="text-white font-mono text-sm font-bold px-2">{horaAtual || '—'}</span>
                            <button onClick={() => setHoraIdx(i => Math.min(horas.length - 1, i + 1))}
                                style={{ minHeight: 'unset', minWidth: 'unset' }}
                                disabled={horaIdx >= horas.length - 1}
                                className="p-1 text-purple-300 hover:text-white disabled:opacity-30">
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                        {/* Seletor rápido */}
                        <select
                            value={horaAtual || ''}
                            onChange={e => setHoraIdx(horas.indexOf(e.target.value))}
                            className="bg-[#2a1a44] text-white text-xs rounded-lg px-2 py-1.5 border border-purple-700/40"
                            style={{ minHeight: 'unset' }}
                        >
                            {horas.map(h => <option key={h} value={h}>{h}</option>)}
                        </select>
                        <button onClick={onClose}
                            style={{ minHeight: 'unset', minWidth: 'unset' }}
                            className="p-2 rounded-lg bg-red-900/40 hover:bg-red-700/60 text-red-300">
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {horaIdx === -1 ? (
                    <div className="p-12 text-center text-purple-400">Nenhum registro com dados para exibir.</div>
                ) : (
                    <div className="p-4 space-y-4">

                        {/* Linha de Gauges */}
                        <div className="grid grid-cols-3 gap-3">
                            {/* Temperatura */}
                            <div className="bg-[#120a24] rounded-xl p-3 border border-purple-800/30">
                                <p className="text-[10px] text-purple-400 uppercase font-bold mb-2 tracking-widest text-center">Temperatura</p>
                                <div className="flex justify-around">
                                    <Gauge label="Mínima" value={reg.temp_minima || 0} min={0} max={Math.max((reg.temp_maxima || 0) * 2, 100)} color="#3b82f6" />
                                    <Gauge label="Máxima" value={reg.temp_maxima || 0} min={0} max={Math.max((reg.temp_maxima || 0) * 2, 100)} color="#60a5fa" />
                                </div>
                            </div>
                            {/* Espessura */}
                            <div className="bg-[#120a24] rounded-xl p-3 border border-purple-800/30">
                                <p className="text-[10px] text-purple-400 uppercase font-bold mb-2 tracking-widest text-center">Espessura (Cab. 1)</p>
                                <div className="flex justify-around">
                                    <Gauge label="Desejada / Freq" value={espStats.freq || reg.esp_freq || 0} min={0} max={Math.max((espStats.max || reg.esp_maxima || 0) * 2, 4)} color="#a855f7" />
                                    <Gauge label="Maior Frequência" value={reg.esp_freq || espStats.freq || 0} min={0} max={Math.max((espStats.max || reg.esp_maxima || 0) * 2, 4)} color="#c084fc" />
                                </div>
                            </div>
                            {/* Espessura Min/Max */}
                            <div className="bg-[#120a24] rounded-xl p-3 border border-purple-800/30">
                                <p className="text-[10px] text-purple-400 uppercase font-bold mb-2 tracking-widest text-center">Espessura Mín / Máx</p>
                                <div className="flex justify-around">
                                    <Gauge label="Mínima" value={espStats.min || reg.esp_minima || 0} min={0} max={Math.max((espStats.max || reg.esp_maxima || 0) * 2, 4)} color="#06b6d4" />
                                    <Gauge label="Máxima" value={espStats.max || reg.esp_maxima || 0} min={0} max={Math.max((espStats.max || reg.esp_maxima || 0) * 2, 4)} color="#22d3ee" />
                                </div>
                            </div>
                        </div>

                        {/* Linha inferior: Diagrama + Barras + Pizza */}
                        <div className="grid grid-cols-3 gap-3">

                            {/* Pontos de Medição */}
                            <div className="bg-[#120a24] rounded-xl p-3 border border-purple-800/30">
                                <p className="text-[10px] text-purple-400 uppercase font-bold mb-3 tracking-widest text-center">Pontos de Medição</p>
                                <PlacaDiagram pontosCab={pontosCab} pontosLarg={pontosLarg}
                                    espMin={espStats.min || reg.esp_minima} espMed={espStats.freq || reg.esp_freq} espMax={espStats.max || reg.esp_maxima}
                                    larg={reg.larg_freq || larg1Stats.freq}
                                    tempMin={reg.temp_minima} tempMax={reg.temp_maxima}
                                />
                            </div>

                            {/* Gráfico de Barras */}
                            <div className="bg-[#120a24] rounded-xl p-3 border border-purple-800/30">
                                <p className="text-[10px] text-purple-400 uppercase font-bold mb-2 tracking-widest text-center">Distribuição Espessura</p>
                                {barData.length === 0 ? (
                                    <div className="flex items-center justify-center h-40 text-slate-500 text-xs">Sem dados</div>
                                ) : (
                                    <ResponsiveContainer width="100%" height={180}>
                                        <BarChart data={barData} margin={{ top: 20, right: 10, left: -20, bottom: 5 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#2a1a44" />
                                            <XAxis dataKey="val" tick={{ fill: '#a78bfa', fontSize: 11 }} />
                                            <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
                                            <Tooltip
                                                contentStyle={{ background: '#1e1035', border: '1px solid #7c3aed', borderRadius: 8 }}
                                                labelStyle={{ color: '#c4b5fd' }}
                                                formatter={(v) => [`${v}%`, 'Frequência']}
                                            />
                                            <Bar dataKey="pct" radius={[4, 4, 0, 0]}>
                                                {barData.map((_, i) => <Cell key={i} fill={CORES_PIE[i % CORES_PIE.length]} />)}
                                                <LabelList dataKey="pct" position="top" formatter={v => `${v}%`} style={{ fill: '#e2e8f0', fontSize: 10 }} />
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                )}
                            </div>

                            {/* Gráfico de Pizza */}
                            <div className="bg-[#120a24] rounded-xl p-3 border border-purple-800/30">
                                <p className="text-[10px] text-purple-400 uppercase font-bold mb-2 tracking-widest text-center">Gráfico de Pizza</p>
                                {pieData.length === 0 ? (
                                    <div className="flex items-center justify-center h-40 text-slate-500 text-xs">Sem dados</div>
                                ) : (
                                    <ResponsiveContainer width="100%" height={180}>
                                        <PieChart>
                                            <Pie data={pieData} cx="50%" cy="50%" outerRadius={75} dataKey="value"
                                                label={({ name, value }) => `${name} ${value}%`}
                                                labelLine={{ stroke: '#6b21a8' }}
                                            >
                                                {pieData.map((_, i) => <Cell key={i} fill={CORES_PIE[i % CORES_PIE.length]} />)}
                                            </Pie>
                                            <Tooltip
                                                contentStyle={{ background: '#1e1035', border: '1px solid #7c3aed', borderRadius: 8 }}
                                                formatter={(v) => [`${v}%`]}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

/* ── Diagrama de placa ── */
function PlacaDiagram({ pontosCab, pontosLarg, espMin, espMed, espMax, larg, tempMin, tempMax }) {
    const fmt = v => (v > 0 ? Number(v).toFixed(1) : '—');
    return (
        <div className="relative flex flex-col items-center">
            <svg viewBox="0 0 260 160" width="100%" className="max-h-[160px]">
                {/* Placa */}
                <rect x="50" y="30" width="160" height="100" rx="4" fill="#854d0e" stroke="#a16207" strokeWidth="1.5" opacity="0.85" />
                {/* Linhas de textura madeira */}
                {[40,55,70,85,100].map(y => (
                    <line key={y} x1="52" y1={30 + y * 0.9} x2="208" y2={30 + y * 0.9} stroke="#92400e" strokeWidth="0.5" opacity="0.5" />
                ))}
                {/* Labels cabeceira (topo) */}
                {pontosCab.slice(0, 6).map((v, i) => {
                    const x = 60 + i * 26;
                    return (
                        <g key={i}>
                            <line x1={x} y1={20} x2={x} y2={30} stroke="#a78bfa" strokeWidth="1" />
                            <text x={x} y={15} textAnchor="middle" fill="#c4b5fd" fontSize="8" fontWeight="bold">{fmt(v)}</text>
                        </g>
                    );
                })}
                {/* Labels largura (lado direito) */}
                {pontosLarg.slice(0, 8).map((v, i) => {
                    const y = 38 + i * 12;
                    return (
                        <g key={i}>
                            <line x1={210} y1={y} x2={222} y2={y} stroke="#fbbf24" strokeWidth="1" />
                            <text x={226} y={y + 3} fill="#fde68a" fontSize="8">{fmt(v)}</text>
                        </g>
                    );
                })}
                {/* Labels ESP no canto inferior */}
                <text x="54" y="148" fill="#94a3b8" fontSize="8">ESP</text>
                <text x="52" y="158" fill="#94a3b8" fontSize="7">MÍN</text>
                <text x="82" y="158" fill="#94a3b8" fontSize="7">MED</text>
                <text x="112" y="158" fill="#94a3b8" fontSize="7">MÁX</text>
                <text x="52" y="168" fill="#c4b5fd" fontSize="9" fontWeight="bold">{fmt(espMin)}</text>
                <text x="82" y="168" fill="#c4b5fd" fontSize="9" fontWeight="bold">{fmt(espMed)}</text>
                <text x="112" y="168" fill="#c4b5fd" fontSize="9" fontWeight="bold">{fmt(espMax)}</text>
                {/* LARG label */}
                <text x="54" y="42" fill="#94a3b8" fontSize="7">LARG</text>
            </svg>
            {/* Temp na base */}
            <div className="flex gap-4 mt-1 text-xs">
                <span className="text-slate-400">MÁX TEMP: <span className="text-blue-300 font-bold">{fmt(tempMax)}</span></span>
                <span className="text-slate-400">MÍN TEMP: <span className="text-blue-300 font-bold">{fmt(tempMin)}</span></span>
            </div>
        </div>
    );
}