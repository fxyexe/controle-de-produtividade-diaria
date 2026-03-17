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
                    <div className="flex-1 overflow-auto p-5 flex flex-col gap-5">

                        {/* Linha de Gauges */}
                        <div className="grid grid-cols-3 gap-4">
                            {/* Temperatura */}
                            <div className="bg-[#120a24] rounded-2xl p-4 border border-purple-800/30 flex flex-col">
                                <p className="text-xs text-purple-400 uppercase font-bold mb-3 tracking-widest text-center">Temperatura</p>
                                <div className="flex justify-around flex-1 items-center">
                                    <Gauge label="Mínima" value={reg.temp_minima || 0} min={0} max={Math.max((reg.temp_maxima || 0) * 2, 100)} color="#3b82f6" />
                                    <Gauge label="Máxima" value={reg.temp_maxima || 0} min={0} max={Math.max((reg.temp_maxima || 0) * 2, 100)} color="#60a5fa" />
                                </div>
                            </div>
                            {/* Espessura */}
                            <div className="bg-[#120a24] rounded-2xl p-4 border border-purple-800/30 flex flex-col">
                                <p className="text-xs text-purple-400 uppercase font-bold mb-3 tracking-widest text-center">Espessura (Cab. 1)</p>
                                <div className="flex justify-around flex-1 items-center">
                                    <Gauge label="Desejada / Freq" value={espStats.freq || reg.esp_freq || 0} min={0} max={Math.max((espStats.max || reg.esp_maxima || 0) * 2, 4)} color="#a855f7" />
                                    <Gauge label="Maior Frequência" value={reg.esp_freq || espStats.freq || 0} min={0} max={Math.max((espStats.max || reg.esp_maxima || 0) * 2, 4)} color="#c084fc" />
                                </div>
                            </div>
                            {/* Espessura Min/Max */}
                            <div className="bg-[#120a24] rounded-2xl p-4 border border-purple-800/30 flex flex-col">
                                <p className="text-xs text-purple-400 uppercase font-bold mb-3 tracking-widest text-center">Espessura Mín / Máx</p>
                                <div className="flex justify-around flex-1 items-center">
                                    <Gauge label="Mínima" value={espStats.min || reg.esp_minima || 0} min={0} max={Math.max((espStats.max || reg.esp_maxima || 0) * 2, 4)} color="#06b6d4" />
                                    <Gauge label="Máxima" value={espStats.max || reg.esp_maxima || 0} min={0} max={Math.max((espStats.max || reg.esp_maxima || 0) * 2, 4)} color="#22d3ee" />
                                </div>
                            </div>
                        </div>

                        {/* Linha inferior: Diagrama + Barras + Pizza */}
                        <div className="grid grid-cols-3 gap-4 flex-1 min-h-0">

                            {/* Pontos de Medição */}
                            <div className="bg-[#120a24] rounded-2xl p-4 border border-purple-800/30 flex flex-col">
                                <p className="text-xs text-purple-400 uppercase font-bold mb-3 tracking-widest text-center">Pontos de Medição</p>
                                <div className="flex-1 flex items-center justify-center">
                                    <PlacaDiagram pontosCab={pontosCab} pontosLarg={pontosLarg}
                                        espMin={espStats.min || reg.esp_minima} espMed={espStats.freq || reg.esp_freq} espMax={espStats.max || reg.esp_maxima}
                                        larg={reg.larg_freq || larg1Stats.freq}
                                        tempMin={reg.temp_minima} tempMax={reg.temp_maxima}
                                    />
                                </div>
                            </div>

                            {/* Gráfico de Barras */}
                            <div className="bg-[#120a24] rounded-2xl p-4 border border-purple-800/30 flex flex-col">
                                <p className="text-xs text-purple-400 uppercase font-bold mb-3 tracking-widest text-center">Distribuição Espessura</p>
                                {barData.length === 0 ? (
                                    <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">Sem dados</div>
                                ) : (
                                    <div className="flex-1 min-h-0">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={barData} margin={{ top: 24, right: 16, left: -10, bottom: 8 }}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#2a1a44" />
                                                <XAxis dataKey="val" tick={{ fill: '#a78bfa', fontSize: 13 }} />
                                                <YAxis tick={{ fill: '#64748b', fontSize: 12 }} />
                                                <Tooltip
                                                    contentStyle={{ background: '#1e1035', border: '1px solid #7c3aed', borderRadius: 8 }}
                                                    labelStyle={{ color: '#c4b5fd' }}
                                                    formatter={(v) => [`${v}%`, 'Frequência']}
                                                />
                                                <Bar dataKey="pct" radius={[6, 6, 0, 0]}>
                                                    {barData.map((_, i) => <Cell key={i} fill={CORES_PIE[i % CORES_PIE.length]} />)}
                                                    <LabelList dataKey="pct" position="top" formatter={v => `${v}%`} style={{ fill: '#e2e8f0', fontSize: 12 }} />
                                                </Bar>
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                )}
                            </div>

                            {/* Gráfico de Pizza */}
                            <div className="bg-[#120a24] rounded-2xl p-4 border border-purple-800/30 flex flex-col">
                                <p className="text-xs text-purple-400 uppercase font-bold mb-3 tracking-widest text-center">Gráfico de Pizza</p>
                                {pieData.length === 0 ? (
                                    <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">Sem dados</div>
                                ) : (
                                    <div className="flex-1 min-h-0">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Pie data={pieData} cx="50%" cy="50%" outerRadius="65%" dataKey="value"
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

    // Coordenadas isométricas da placa
    // Topo-esquerda, Topo-direita, Base-direita, Base-esquerda (face superior)
    // Perspectiva como na imagem: placa inclinada
    const W = 320, H = 300;

    // 4 cantos da face SUPERIOR da placa (perspectiva isométrica)
    // TL = topo-esquerda, TR = topo-direita, BR = base-direita, BL = base-esquerda
    const TL = { x: 60,  y: 60  };
    const TR = { x: 220, y: 30  };
    const BR = { x: 260, y: 140 };
    const BL = { x: 100, y: 170 };

    // Espessura visual da placa
    const thick = 14;
    // Face frontal (baixo)
    const BL2 = { x: BL.x,     y: BL.y + thick };
    const BR2 = { x: BR.x,     y: BR.y + thick };
    // Face lateral direita
    const TR2 = { x: TR.x,     y: TR.y + thick };

    // Interpolação linear entre dois pontos
    const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

    // Pontos na face superior
    // Cabeceira: 6 pontos ao longo da borda SUPERIOR (TL→TR)
    const cabPts = [0,1,2,3,4,5].map(i => lerp(TL, TR, (i + 0.5) / 6));

    // Largura: 8 pontos ao longo da borda DIREITA (TR→BR)  
    const largPts = [0,1,2,3,4,5,6,7].map(i => lerp(TR, BR, (i + 0.5) / 8));

    // Textura de madeira (linhas horizontais na face superior)
    const grainLines = [0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map(t => ({
        p1: lerp(TL, BL, t),
        p2: lerp(TR, BR, t),
    }));

    // Cores da madeira
    const woodFace  = '#c8a96e';
    const woodDark  = '#a07840';
    const woodFront = '#8b6535';
    const woodSide  = '#9a7345';

    return (
        <div className="flex flex-col items-center w-full">
            <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxHeight: 280 }}>

                {/* ── Sombra ── */}
                <ellipse cx="165" cy="200" rx="110" ry="14" fill="rgba(0,0,0,0.35)" />

                {/* ── Face frontal (baixo) ── */}
                <polygon
                    points={`${BL.x},${BL.y} ${BR.x},${BR.y} ${BR2.x},${BR2.y} ${BL2.x},${BL2.y}`}
                    fill={woodFront}
                />

                {/* ── Face lateral direita ── */}
                <polygon
                    points={`${BR.x},${BR.y} ${TR.x},${TR.y} ${TR2.x},${TR2.y} ${BR2.x},${BR2.y}`}
                    fill={woodSide}
                />

                {/* ── Face superior (topo da placa) ── */}
                <polygon
                    points={`${TL.x},${TL.y} ${TR.x},${TR.y} ${BR.x},${BR.y} ${BL.x},${BL.y}`}
                    fill={woodFace}
                />
                {/* Textura grão */}
                {grainLines.map((g, i) => (
                    <line key={i}
                        x1={g.p1.x} y1={g.p1.y} x2={g.p2.x} y2={g.p2.y}
                        stroke={woodDark} strokeWidth="0.7" opacity="0.45"
                    />
                ))}
                {/* Borda superior */}
                <polygon
                    points={`${TL.x},${TL.y} ${TR.x},${TR.y} ${BR.x},${BR.y} ${BL.x},${BL.y}`}
                    fill="none" stroke="#7a5520" strokeWidth="1.2"
                />

                {/* ── Label LARG (lado esquerdo da placa) ── */}
                <text x={TL.x - 6} y={TL.y + (BL.y - TL.y) * 0.45} textAnchor="end"
                    fill="white" fontSize="10" fontWeight="bold">LARG</text>

                {/* ── Pontos CABECEIRA (borda superior TL→TR) ── */}
                {cabPts.map((pt, i) => {
                    const val = pontosCab[i];
                    // linha diagonal saindo da borda de cima, apontando para cima-esquerda
                    const lx = pt.x - 8;
                    const ly = pt.y - 18;
                    return (
                        <g key={i}>
                            <line x1={pt.x} y1={pt.y} x2={lx} y2={ly}
                                stroke="white" strokeWidth="1" />
                            <text x={lx} y={ly - 3} textAnchor="middle"
                                fill="white" fontSize="10" fontWeight="bold">{fmt(val)}</text>
                        </g>
                    );
                })}

                {/* ── Pontos LARGURA (borda direita TR→BR) ── */}
                {largPts.map((pt, i) => {
                    const val = pontosLarg[i];
                    // linha diagonal saindo para a direita
                    const lx = pt.x + 20;
                    const ly = pt.y - 6;
                    return (
                        <g key={i}>
                            <line x1={pt.x} y1={pt.y} x2={lx} y2={ly}
                                stroke="white" strokeWidth="1" />
                            <text x={lx + 2} y={ly + 3} textAnchor="start"
                                fill="white" fontSize="10" fontWeight="bold">{fmt(val)}</text>
                        </g>
                    );
                })}

                {/* ── ESP MÍN / MED / MÁX  (canto inferior direito, como na imagem) ── */}
                {/* Linha horizontal de referência */}
                <line x1={BR.x - 10} y1={BR.y + thick + 22} x2={BR.x + 50} y2={BR.y + thick + 22}
                    stroke="#94a3b8" strokeWidth="0.8" />
                {/* Tracinhos verticais */}
                {[0, 25, 50].map(dx => (
                    <line key={dx} x1={BR.x - 10 + dx} y1={BR.y + thick + 19}
                        x2={BR.x - 10 + dx} y2={BR.y + thick + 25}
                        stroke="#94a3b8" strokeWidth="0.8" />
                ))}
                <text x={BR.x + 20} y={BR.y + thick + 14} textAnchor="middle"
                    fill="white" fontSize="9" fontWeight="bold">ESP</text>
                <text x={BR.x - 10} y={BR.y + thick + 34} textAnchor="middle"
                    fill="#94a3b8" fontSize="8">MÍN</text>
                <text x={BR.x + 15} y={BR.y + thick + 34} textAnchor="middle"
                    fill="#94a3b8" fontSize="8">MED</text>
                <text x={BR.x + 40} y={BR.y + thick + 34} textAnchor="middle"
                    fill="#94a3b8" fontSize="8">MÁX</text>
                <text x={BR.x - 10} y={BR.y + thick + 46} textAnchor="middle"
                    fill="white" fontSize="11" fontWeight="bold">{fmt(espMin)}</text>
                <text x={BR.x + 15} y={BR.y + thick + 46} textAnchor="middle"
                    fill="white" fontSize="11" fontWeight="bold">{fmt(espMed)}</text>
                <text x={BR.x + 40} y={BR.y + thick + 46} textAnchor="middle"
                    fill="white" fontSize="11" fontWeight="bold">{fmt(espMax)}</text>

                {/* ── MÁX TEMP / MÍN TEMP (canto inferior esquerdo) ── */}
                <text x={TL.x - 20} y={BL2.y + 26} fill="white" fontSize="10" fontWeight="bold">
                    MÁX TEMP —  {fmt(tempMax)}
                </text>
                <text x={TL.x - 20} y={BL2.y + 40} fill="white" fontSize="10" fontWeight="bold">
                    MÍN TEMP —  {fmt(tempMin)}
                </text>

            </svg>
        </div>
    );
}