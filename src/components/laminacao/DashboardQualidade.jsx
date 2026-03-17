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
    const cx = 90, cy = 90, r = 72;

    const fillEnd = {
        x: cx + r * Math.cos(toRad(angle)),
        y: cy + r * Math.sin(toRad(angle))
    };
    const largeArc = pct > 0.5 ? 1 : 0;

    return (
        <div className="flex flex-col items-center flex-1">
            <p className="text-[clamp(10px,1vw,13px)] text-slate-400 uppercase tracking-wide mb-1 text-center">{label}</p>
            <svg width="100%" viewBox="0 0 180 110" style={{ maxWidth: 200 }}>
                <path
                    d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
                    fill="none" stroke="#334155" strokeWidth="14" strokeLinecap="round"
                />
                {pct > 0 && (
                    <path
                        d={`M ${cx - r} ${cy} A ${r} ${r} 0 ${largeArc} 1 ${fillEnd.x} ${fillEnd.y}`}
                        fill="none" stroke={color} strokeWidth="14" strokeLinecap="round"
                    />
                )}
                <text x={cx} y={cy + 4} textAnchor="middle" fill="white" fontSize="26" fontWeight="bold">{value != null ? value : '—'}</text>
                <text x={cx - r + 6} y={cy + 20} textAnchor="middle" fill="#94a3b8" fontSize="11">{min}</text>
                <text x={cx + r - 6} y={cy + 20} textAnchor="middle" fill="#94a3b8" fontSize="11">{max}</text>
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

    // ESPESSURA: vem das 20 lâminas da aba Conf. Lâminas (lamina_01 a lamina_20)
    const laminaVals = Array.from({ length: 20 }, (_, i) =>
        parseFloat(confLamina[`lamina_${String(i + 1).padStart(2, '0')}`]) || 0
    );
    const espStats = calcFreqMinMax(laminaVals);

    // LARGURA: vem dos 16 pontos larg1+larg2 do registro do Controle Principal
    const larg1Vals = [1,2,3,4,5,6,7,8].map(i => parseFloat(reg[`larg1_p${i}`]) || 0);
    const larg2Vals = [1,2,3,4,5,6,7,8].map(i => parseFloat(reg[`larg2_p${i}`]) || 0);
    const largAllVals = [...larg1Vals, ...larg2Vals];
    const larg1Stats = calcFreqMinMax(largAllVals);

    // Distribuição de frequência de espessura (para barras e pizza) — das 20 lâminas
    const espPositivos = laminaVals.filter(v => v > 0);
    const freqMap = {};
    espPositivos.forEach(v => { const k = v.toFixed(1); freqMap[k] = (freqMap[k] || 0) + 1; });
    const total = espPositivos.length || 1;
    const barData = Object.entries(freqMap)
        .sort((a, b) => parseFloat(b[1]) - parseFloat(a[1]))
        .map(([val, cnt]) => ({
            val: `[${val}]`,
            pct: Math.round((cnt / total) * 100),
            cnt
        }));

    const pieData = barData.map(d => ({ name: d.val, value: d.pct }));

    // Pontos para o diagrama de placa
    const pontosCab = laminaVals.slice(0, 6); // primeiras 6 lâminas representam cabeceira
    const pontosLarg = larg1Vals;

    return (
        <div className="fixed inset-0 z-50 bg-[#0d0820] flex flex-col overflow-hidden">
            <div className="w-full h-full bg-[#0d0820] flex flex-col">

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
                    <div className="flex-1 flex items-center justify-center text-purple-400 text-lg">Nenhum registro com dados para exibir.</div>
                ) : (
                    <div className="flex-1 overflow-hidden p-[2vh] flex flex-col gap-[2vh]">

                        {/* Linha de Gauges — altura ~30% */}
                        <div className="grid grid-cols-3 gap-[2vw]" style={{ height: '28%' }}>
                            <div className="bg-[#120a24] rounded-2xl px-[2vw] py-[1.5vh] border border-purple-800/30 flex flex-col">
                                <p className="text-[clamp(10px,1vw,14px)] text-purple-400 uppercase font-bold tracking-widest text-center mb-1">Temperatura</p>
                                <div className="flex justify-around flex-1 items-center gap-2">
                                    <Gauge label="Mínima" value={reg.temp_minima || 0} min={0} max={Math.max((reg.temp_maxima || 0) * 2, 100)} color="#3b82f6" />
                                    <Gauge label="Máxima" value={reg.temp_maxima || 0} min={0} max={Math.max((reg.temp_maxima || 0) * 2, 100)} color="#60a5fa" />
                                </div>
                            </div>
                            <div className="bg-[#120a24] rounded-2xl px-[2vw] py-[1.5vh] border border-purple-800/30 flex flex-col">
                                <p className="text-[clamp(10px,1vw,14px)] text-purple-400 uppercase font-bold tracking-widest text-center mb-1">Espessura (Cab. 1)</p>
                                <div className="flex justify-around flex-1 items-center gap-2">
                                    <Gauge label="Desejada / Freq" value={espStats.freq || reg.esp_freq || 0} min={0} max={Math.max((espStats.max || reg.esp_maxima || 0) * 2, 4)} color="#a855f7" />
                                    <Gauge label="Maior Frequência" value={reg.esp_freq || espStats.freq || 0} min={0} max={Math.max((espStats.max || reg.esp_maxima || 0) * 2, 4)} color="#c084fc" />
                                </div>
                            </div>
                            <div className="bg-[#120a24] rounded-2xl px-[2vw] py-[1.5vh] border border-purple-800/30 flex flex-col">
                                <p className="text-[clamp(10px,1vw,14px)] text-purple-400 uppercase font-bold tracking-widest text-center mb-1">Espessura Mín / Máx</p>
                                <div className="flex justify-around flex-1 items-center gap-2">
                                    <Gauge label="Mínima" value={espStats.min || reg.esp_minima || 0} min={0} max={Math.max((espStats.max || reg.esp_maxima || 0) * 2, 4)} color="#06b6d4" />
                                    <Gauge label="Máxima" value={espStats.max || reg.esp_maxima || 0} min={0} max={Math.max((espStats.max || reg.esp_maxima || 0) * 2, 4)} color="#22d3ee" />
                                </div>
                            </div>
                        </div>

                        {/* Linha inferior — altura ~66% */}
                        <div className="grid grid-cols-3 gap-[2vw]" style={{ height: '66%' }}>

                            <div className="bg-[#120a24] rounded-2xl px-[2vw] py-[1.5vh] border border-purple-800/30 flex flex-col">
                                <p className="text-[clamp(10px,1vw,14px)] text-purple-400 uppercase font-bold tracking-widest text-center mb-2">Pontos de Medição</p>
                                <div className="flex-1 flex items-center justify-center min-h-0">
                                    <PlacaDiagram pontosCab={pontosCab} pontosLarg={pontosLarg}
                                        espMin={espStats.min || reg.esp_minima} espMed={espStats.freq || reg.esp_freq} espMax={espStats.max || reg.esp_maxima}
                                        larg={reg.larg_freq || larg1Stats.freq}
                                        tempMin={reg.temp_minima} tempMax={reg.temp_maxima}
                                    />
                                </div>
                            </div>

                            <div className="bg-[#120a24] rounded-2xl px-[2vw] py-[1.5vh] border border-purple-800/30 flex flex-col">
                                <p className="text-[clamp(10px,1vw,14px)] text-purple-400 uppercase font-bold tracking-widest text-center mb-2">Distribuição Espessura</p>
                                {barData.length === 0 ? (
                                    <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">Sem dados</div>
                                ) : (
                                    <div className="flex-1 min-h-0">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={barData} margin={{ top: 28, right: 20, left: -10, bottom: 10 }}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#2a1a44" />
                                                <XAxis dataKey="val" tick={{ fill: '#a78bfa', fontSize: 14 }} />
                                                <YAxis tick={{ fill: '#64748b', fontSize: 12 }} />
                                                <Tooltip
                                                    contentStyle={{ background: '#1e1035', border: '1px solid #7c3aed', borderRadius: 8 }}
                                                    labelStyle={{ color: '#c4b5fd' }}
                                                    formatter={(v) => [`${v}%`, 'Frequência']}
                                                />
                                                <Bar dataKey="pct" radius={[6, 6, 0, 0]}>
                                                    {barData.map((_, i) => <Cell key={i} fill={CORES_PIE[i % CORES_PIE.length]} />)}
                                                    <LabelList dataKey="pct" position="top" formatter={v => `${v}%`} style={{ fill: '#e2e8f0', fontSize: 13 }} />
                                                </Bar>
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                )}
                            </div>

                            <div className="bg-[#120a24] rounded-2xl px-[2vw] py-[1.5vh] border border-purple-800/30 flex flex-col">
                                <p className="text-[clamp(10px,1vw,14px)] text-purple-400 uppercase font-bold tracking-widest text-center mb-2">Gráfico de Pizza</p>
                                {pieData.length === 0 ? (
                                    <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">Sem dados</div>
                                ) : (
                                    <div className="flex-1 min-h-0">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Pie data={pieData} cx="50%" cy="50%" outerRadius="60%" dataKey="value"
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
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

/* ── Diagrama de placa isométrica ── */
function PlacaDiagram({ pontosCab, pontosLarg, espMin, espMed, espMax, larg, tempMin, tempMax }) {
    const fmt = v => (v != null && v > 0 ? Number(v).toFixed(1) : '—');

    const W = 560, H = 480;

    const TL = { x: 90,  y: 90  };
    const TR = { x: 360, y: 45  };
    const BR = { x: 420, y: 230 };
    const BL = { x: 150, y: 275 };

    const thick = 22;
    const BL2 = { x: BL.x, y: BL.y + thick };
    const BR2 = { x: BR.x, y: BR.y + thick };
    const TR2 = { x: TR.x, y: TR.y + thick };

    const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

    const cabPts  = [0,1,2,3,4,5].map(i => lerp(TL, TR, (i + 0.5) / 6));
    const largPts = [0,1,2,3,4,5,6,7].map(i => lerp(TR, BR, (i + 0.5) / 8));

    const grainLines = [0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map(t => ({
        p1: lerp(TL, BL, t),
        p2: lerp(TR, BR, t),
    }));

    const woodFace  = '#c8a96e';
    const woodDark  = '#a07840';
    const woodFront = '#8b6535';
    const woodSide  = '#9a7345';

    return (
        <div className="w-full h-full flex items-center justify-center">
            <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet">

                {/* Sombra */}
                <ellipse cx="255" cy="320" rx="175" ry="20" fill="rgba(0,0,0,0.35)" />

                {/* Face frontal */}
                <polygon points={`${BL.x},${BL.y} ${BR.x},${BR.y} ${BR2.x},${BR2.y} ${BL2.x},${BL2.y}`} fill={woodFront} />
                {/* Face lateral direita */}
                <polygon points={`${BR.x},${BR.y} ${TR.x},${TR.y} ${TR2.x},${TR2.y} ${BR2.x},${BR2.y}`} fill={woodSide} />
                {/* Face superior */}
                <polygon points={`${TL.x},${TL.y} ${TR.x},${TR.y} ${BR.x},${BR.y} ${BL.x},${BL.y}`} fill={woodFace} />
                {grainLines.map((g, i) => (
                    <line key={i} x1={g.p1.x} y1={g.p1.y} x2={g.p2.x} y2={g.p2.y}
                        stroke={woodDark} strokeWidth="1" opacity="0.45" />
                ))}
                <polygon points={`${TL.x},${TL.y} ${TR.x},${TR.y} ${BR.x},${BR.y} ${BL.x},${BL.y}`}
                    fill="none" stroke="#7a5520" strokeWidth="1.5" />

                {/* Label LARG */}
                <text x={TL.x - 10} y={TL.y + (BL.y - TL.y) * 0.45} textAnchor="end"
                    fill="white" fontSize="16" fontWeight="bold">LARG</text>

                {/* Pontos CABECEIRA */}
                {cabPts.map((pt, i) => {
                    const val = pontosCab[i];
                    const lx = pt.x - 12;
                    const ly = pt.y - 28;
                    return (
                        <g key={i}>
                            <line x1={pt.x} y1={pt.y} x2={lx} y2={ly} stroke="white" strokeWidth="1.5" />
                            <text x={lx} y={ly - 5} textAnchor="middle"
                                fill="white" fontSize="16" fontWeight="bold">{fmt(val)}</text>
                        </g>
                    );
                })}

                {/* Pontos LARGURA */}
                {largPts.map((pt, i) => {
                    const val = pontosLarg[i];
                    const lx = pt.x + 30;
                    const ly = pt.y - 8;
                    return (
                        <g key={i}>
                            <line x1={pt.x} y1={pt.y} x2={lx} y2={ly} stroke="white" strokeWidth="1.5" />
                            <text x={lx + 4} y={ly + 5} textAnchor="start"
                                fill="white" fontSize="16" fontWeight="bold">{fmt(val)}</text>
                        </g>
                    );
                })}

                {/* ESP MÍN / MED / MÁX */}
                <line x1={BR.x} y1={BR.y + thick + 32} x2={BR.x + 80} y2={BR.y + thick + 32}
                    stroke="#94a3b8" strokeWidth="1" />
                {[0, 40, 80].map(dx => (
                    <line key={dx} x1={BR.x + dx} y1={BR.y + thick + 28}
                        x2={BR.x + dx} y2={BR.y + thick + 36}
                        stroke="#94a3b8" strokeWidth="1" />
                ))}
                <text x={BR.x + 40} y={BR.y + thick + 20} textAnchor="middle"
                    fill="white" fontSize="15" fontWeight="bold">ESP</text>
                <text x={BR.x}      y={BR.y + thick + 52} textAnchor="middle" fill="#94a3b8" fontSize="13">MÍN</text>
                <text x={BR.x + 40} y={BR.y + thick + 52} textAnchor="middle" fill="#94a3b8" fontSize="13">MED</text>
                <text x={BR.x + 80} y={BR.y + thick + 52} textAnchor="middle" fill="#94a3b8" fontSize="13">MÁX</text>
                <text x={BR.x}      y={BR.y + thick + 70} textAnchor="middle" fill="white" fontSize="17" fontWeight="bold">{fmt(espMin)}</text>
                <text x={BR.x + 40} y={BR.y + thick + 70} textAnchor="middle" fill="white" fontSize="17" fontWeight="bold">{fmt(espMed)}</text>
                <text x={BR.x + 80} y={BR.y + thick + 70} textAnchor="middle" fill="white" fontSize="17" fontWeight="bold">{fmt(espMax)}</text>

                {/* TEMP */}
                <text x={TL.x - 30} y={BL2.y + 36} fill="white" fontSize="15" fontWeight="bold">MÁX TEMP — {fmt(tempMax)}</text>
                <text x={TL.x - 30} y={BL2.y + 58} fill="white" fontSize="15" fontWeight="bold">MÍN TEMP — {fmt(tempMin)}</text>

            </svg>
        </div>
    );
}