import React, { useState } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

const HORAS = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`);

/* ── Cor baseada na tolerância ── */
function getCorEspessura(val, desejada) {
    if (!desejada || desejada === 0) return '#a855f7';
    const diff = Math.abs(val - desejada);
    if (diff <= 0.1) return '#22c55e';       // verde — dentro
    if (diff <= 0.2) return '#eab308';       // amarelo — borda
    return '#ef4444';                         // vermelho — fora
}

/* ── Gauge SVG ── */
function Gauge({ value, min, max, label, color = '#3b82f6' }) {
    const safeMax = max > min ? max : min + 1;
    const pct = Math.min(1, Math.max(0, (value - min) / (safeMax - min)));
    const angle = -180 + pct * 180;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const cx = 90, cy = 90, r = 72;
    const fillEnd = {
        x: cx + r * Math.cos(toRad(angle)),
        y: cy + r * Math.sin(toRad(angle))
    };
    const largeArc = pct > 0.5 ? 1 : 0;

    return (
        <div className="flex flex-col items-center flex-1">
            <p className="text-[clamp(9px,0.8vw,12px)] text-slate-400 uppercase tracking-wide mb-0 text-center leading-tight">{label}</p>
            <svg width="100%" viewBox="0 0 180 110" style={{ maxWidth: 180 }}>
                <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
                    fill="none" stroke="#334155" strokeWidth="14" strokeLinecap="round" />
                {pct > 0 && (
                    <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 ${largeArc} 1 ${fillEnd.x} ${fillEnd.y}`}
                        fill="none" stroke={color} strokeWidth="14" strokeLinecap="round" />
                )}
                <text x={cx} y={cy + 4} textAnchor="middle" fill="white" fontSize="26" fontWeight="bold">
                    {value != null && value > 0 ? Number(value).toFixed(1) : '—'}
                </text>
                <text x={cx - r + 8} y={cy + 20} textAnchor="middle" fill="#94a3b8" fontSize="11">{Number(min).toFixed(1)}</text>
                <text x={cx + r - 8} y={cy + 20} textAnchor="middle" fill="#94a3b8" fontSize="11">{Number(max).toFixed(1)}</text>
            </svg>
        </div>
    );
}

function calcFreqMinMax(vals) {
    const pos = vals.filter(v => v > 0);
    if (pos.length === 0) return { freq: 0, min: 0, max: 0 };
    const contagem = {};
    pos.forEach(v => { contagem[v] = (contagem[v] || 0) + 1; });
    const freq = parseFloat(Object.entries(contagem).sort((a, b) => b[1] - a[1])[0][0]);
    return { freq, min: Math.min(...pos), max: Math.max(...pos) };
}

export default function DashboardQualidade({ folha, onClose }) {
    const horas = HORAS.filter(h => {
        const reg = folha.registros?.find(r => r.hora === h);
        const conf = folha.conferencia_laminas?.find(l => l.hora === h);
        const temLaminas = conf && Array.from({ length: 20 }, (_, i) =>
            parseFloat(conf[`lamina_${String(i + 1).padStart(2, '0')}`]) || 0
        ).some(v => v > 0);
        return (reg && (reg.temp_minima > 0 || reg.temp_maxima > 0)) || temLaminas;
    });

    const [horaIdx, setHoraIdx] = useState(horas.length > 0 ? 0 : -1);
    const horaAtual = horaIdx >= 0 ? horas[horaIdx] : null;
    const reg = horaAtual ? (folha.registros?.find(r => r.hora === horaAtual) || {}) : {};
    const confLamina = horaAtual ? (folha.conferencia_laminas?.find(l => l.hora === horaAtual) || {}) : {};

    // ESPESSURA: das 20 lâminas da aba Conf. Lâminas
    const laminaVals = Array.from({ length: 20 }, (_, i) =>
        parseFloat(confLamina[`lamina_${String(i + 1).padStart(2, '0')}`]) || 0
    );
    const espStats = calcFreqMinMax(laminaVals);

    // LARGURA: dos 16 pontos larg1+larg2 do Controle Principal
    const larg1Vals = [1,2,3,4,5,6,7,8].map(i => parseFloat(reg[`larg1_p${i}`]) || 0);
    const larg2Vals = [1,2,3,4,5,6,7,8].map(i => parseFloat(reg[`larg2_p${i}`]) || 0);
    const largStats = calcFreqMinMax([...larg1Vals, ...larg2Vals]);

    // Espessura desejada = freq (valor mais frequente = desejado)
    const espDesejada = espStats.freq;

    // Distribuição de frequência das 20 lâminas
    const espPos = laminaVals.filter(v => v > 0);
    const freqMap = {};
    espPos.forEach(v => { const k = Number(v).toFixed(1); freqMap[k] = (freqMap[k] || 0) + 1; });
    const totalLam = espPos.length || 1;
    const barData = Object.entries(freqMap)
        .sort((a, b) => parseFloat(a[0]) - parseFloat(b[0]))
        .map(([val, cnt]) => ({
            val: `[${val}]`,
            numVal: parseFloat(val),
            pct: Math.round((cnt / totalLam) * 100),
            cnt,
            cor: getCorEspessura(parseFloat(val), espDesejada)
        }));

    const pieData = barData.map(d => ({ name: d.val, value: d.pct, cor: d.cor }));

    // Pontos para diagrama
    const pontosCab = laminaVals.slice(0, 6);
    const pontosLarg = larg1Vals;

    // Gauge ranges
    const tempRange = Math.max((reg.temp_maxima || 0) * 2, 100);
    const espRange = Math.max(espStats.max * 2, 4);

    return (
        <div className="fixed inset-0 z-50 bg-[#0d0820] flex flex-col overflow-hidden">
            {/* Header */}
            <div className="bg-[#120a24] px-4 py-2 flex items-center justify-between border-b border-purple-800/40 shrink-0">
                <div>
                    <h2 className="text-base font-black text-white tracking-widest uppercase">
                        Controle de Qualidade — Laminação
                    </h2>
                    <p className="text-xs text-purple-300">
                        {folha.data ? new Date(folha.data + 'T12:00:00').toLocaleDateString('pt-BR') : ''}
                        {folha.cliente ? ` · ${folha.cliente}` : ''}
                    </p>
                </div>
                <div className="flex items-center gap-2">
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
                    <select value={horaAtual || ''} onChange={e => setHoraIdx(horas.indexOf(e.target.value))}
                        className="bg-[#2a1a44] text-white text-xs rounded-lg px-2 py-1.5 border border-purple-700/40"
                        style={{ minHeight: 'unset' }}>
                        {horas.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                    <button onClick={onClose} style={{ minHeight: 'unset', minWidth: 'unset' }}
                        className="p-2 rounded-lg bg-red-900/40 hover:bg-red-700/60 text-red-300">
                        <X className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {horaIdx === -1 ? (
                <div className="flex-1 flex items-center justify-center text-purple-400 text-lg">Nenhum registro com dados para exibir.</div>
            ) : (
                <div className="flex-1 overflow-hidden flex flex-col p-[1.5vh] gap-[1.5vh]">

                    {/* Linha de Gauges */}
                    <div className="grid grid-cols-3 gap-[1.5vw] shrink-0" style={{ height: '26%' }}>
                        {/* Temperatura */}
                        <div className="bg-[#120a24] rounded-2xl px-[2vw] py-[1vh] border border-purple-800/30 flex flex-col">
                            <p className="text-[clamp(9px,0.9vw,13px)] text-pink-400 uppercase font-bold tracking-widest text-center mb-0">Temperatura</p>
                            <div className="flex justify-around flex-1 items-center gap-1">
                                <Gauge label="Temperatura Mínima" value={reg.temp_minima || 0} min={0} max={tempRange} color="#3b82f6" />
                                <Gauge label="Temperatura Máxima" value={reg.temp_maxima || 0} min={0} max={tempRange} color="#60a5fa" />
                            </div>
                        </div>
                        {/* Espessura Desejada / Freq */}
                        <div className="bg-[#120a24] rounded-2xl px-[2vw] py-[1vh] border border-purple-800/30 flex flex-col">
                            <p className="text-[clamp(9px,0.9vw,13px)] text-pink-400 uppercase font-bold tracking-widest text-center mb-0">Espessura</p>
                            <div className="flex justify-around flex-1 items-center gap-1">
                                <Gauge label="Espessura Desejada" value={espDesejada} min={0} max={espRange} color="#a855f7" />
                                <Gauge label="Maior Frequência" value={espStats.freq} min={0} max={espRange} color="#c084fc" />
                            </div>
                        </div>
                        {/* Espessura Mín / Máx */}
                        <div className="bg-[#120a24] rounded-2xl px-[2vw] py-[1vh] border border-purple-800/30 flex flex-col">
                            <p className="text-[clamp(9px,0.9vw,13px)] text-pink-400 uppercase font-bold tracking-widest text-center mb-0">Espessura Mín / Máx</p>
                            <div className="flex justify-around flex-1 items-center gap-1">
                                <Gauge label="Espessura Mínima" value={espStats.min} min={0} max={espRange} color="#06b6d4" />
                                <Gauge label="Espessura Máxima" value={espStats.max} min={0} max={espRange} color="#22d3ee" />
                            </div>
                        </div>
                    </div>

                    {/* Linha inferior */}
                    <div className="grid grid-cols-3 gap-[1.5vw] flex-1 min-h-0">
                        {/* Pontos de Medição */}
                        <div className="bg-[#120a24] rounded-2xl px-[1.5vw] py-[1vh] border border-purple-800/30 flex flex-col">
                            <p className="text-[clamp(9px,0.9vw,13px)] text-pink-400 uppercase font-bold tracking-widest text-center mb-1">Pontos de Medição</p>
                            <div className="flex-1 flex items-center justify-center min-h-0">
                                <PlacaDiagram
                                    pontosCab={pontosCab}
                                    pontosLarg={pontosLarg}
                                    espMin={espStats.min} espMed={espStats.freq} espMax={espStats.max}
                                    largMin={largStats.min} largMed={largStats.freq} largMax={largStats.max}
                                    tempMin={reg.temp_minima} tempMax={reg.temp_maxima}
                                    espDesejada={espDesejada}
                                />
                            </div>
                        </div>

                        {/* Gráfico de Coluna */}
                        <div className="bg-[#120a24] rounded-2xl px-[1.5vw] py-[1vh] border border-purple-800/30 flex flex-col">
                            <p className="text-[clamp(9px,0.9vw,13px)] text-pink-400 uppercase font-bold tracking-widest text-center mb-1">Gráfico de Coluna</p>
                            {barData.length === 0 ? (
                                <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">Sem dados</div>
                            ) : (
                                <div className="flex-1 min-h-0">
                                    <GraficoColunaSVG data={barData} />
                                </div>
                            )}
                            <div className="flex justify-center gap-3 mt-1 shrink-0">
                                <span className="flex items-center gap-1 text-[10px] text-slate-400"><span className="w-3 h-3 rounded-sm inline-block bg-green-500"></span>≤ 0,1</span>
                                <span className="flex items-center gap-1 text-[10px] text-slate-400"><span className="w-3 h-3 rounded-sm inline-block bg-yellow-500"></span>≤ 0,2</span>
                                <span className="flex items-center gap-1 text-[10px] text-slate-400"><span className="w-3 h-3 rounded-sm inline-block bg-red-500"></span>&gt; 0,2</span>
                            </div>
                        </div>

                        {/* Gráfico de Pizza */}
                        <div className="bg-[#120a24] rounded-2xl px-[1.5vw] py-[1vh] border border-purple-800/30 flex flex-col">
                            <p className="text-[clamp(9px,0.9vw,13px)] text-pink-400 uppercase font-bold tracking-widest text-center mb-1">Gráfico de Pizza</p>
                            {pieData.length === 0 ? (
                                <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">Sem dados</div>
                            ) : (
                                <div className="flex-1 min-h-0">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie data={pieData} cx="50%" cy="50%" outerRadius="62%" dataKey="value"
                                                label={({ name, value }) => `${name} ${value}%`}
                                                labelLine={{ stroke: '#6b21a8' }}
                                            >
                                                {pieData.map((d, i) => <Cell key={i} fill={d.cor} />)}
                                            </Pie>
                                            <Tooltip
                                                contentStyle={{ background: '#1e1035', border: '1px solid #7c3aed', borderRadius: 8 }}
                                                formatter={(v) => [`${v}%`]}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                            )}
                            <div className="flex justify-center gap-3 mt-1 shrink-0">
                                <span className="flex items-center gap-1 text-[10px] text-slate-400"><span className="w-3 h-3 rounded-sm inline-block bg-green-500"></span>≤ 0,1</span>
                                <span className="flex items-center gap-1 text-[10px] text-slate-400"><span className="w-3 h-3 rounded-sm inline-block bg-yellow-500"></span>≤ 0,2</span>
                                <span className="flex items-center gap-1 text-[10px] text-slate-400"><span className="w-3 h-3 rounded-sm inline-block bg-red-500"></span>&gt; 0,2</span>
                            </div>
                        </div>
                    </div>

                </div>
            )}
        </div>
    );
}

/* ── Gráfico de Coluna SVG customizado ── */
function GraficoColunaSVG({ data }) {
    const W = 400, H = 320;
    const paddingTop = 40, paddingBottom = 36, paddingLeft = 20, paddingRight = 20;
    const chartH = H - paddingTop - paddingBottom;
    const chartW = W - paddingLeft - paddingRight;

    const maxPct = Math.max(...data.map(d => d.pct), 10);
    const barW = 16;
    const gap = chartW / data.length;

    return (
        <div className="w-full h-full flex items-center justify-center">
            <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
                {/* Linha de base */}
                <line x1={paddingLeft} y1={paddingTop + chartH} x2={W - paddingRight} y2={paddingTop + chartH} stroke="#334155" strokeWidth="1.5" />

                {data.map((d, i) => {
                    const barH = (d.pct / maxPct) * chartH;
                    const cx = paddingLeft + gap * i + gap / 2;
                    const x = cx - barW / 2;
                    const y = paddingTop + chartH - barH;

                    return (
                        <g key={i}>
                            {/* Barra */}
                            <rect x={x} y={y} width={barW} height={barH} fill={d.cor} rx="3" ry="3" />
                            {/* Label % acima */}
                            <text x={cx} y={y - 6} textAnchor="middle" fill="white" fontSize="13" fontWeight="bold">
                                {d.pct}%
                            </text>
                            {/* Label valor abaixo */}
                            <text x={cx} y={paddingTop + chartH + 18} textAnchor="middle" fill={d.cor} fontSize="12" fontWeight="bold">
                                {d.val}
                            </text>
                        </g>
                    );
                })}
            </svg>
        </div>
    );
}

/* ── Diagrama de placa isométrica ── */
function PlacaDiagram({ pontosCab, pontosLarg, espMin, espMed, espMax, largMin, largMed, largMax, tempMin, tempMax, espDesejada }) {
    const fmt = v => (v != null && v > 0 ? Number(v).toFixed(1) : '—');
    const getCorPonto = (val) => getCorEspessura(val, espDesejada);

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
        p1: lerp(TL, BL, t), p2: lerp(TR, BR, t),
    }));

    const woodFace = '#c8a96e', woodDark = '#a07840', woodFront = '#8b6535', woodSide = '#9a7345';

    return (
        <div className="w-full h-full flex items-center justify-center">
            <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
                <ellipse cx="255" cy="320" rx="175" ry="20" fill="rgba(0,0,0,0.35)" />
                <polygon points={`${BL.x},${BL.y} ${BR.x},${BR.y} ${BR2.x},${BR2.y} ${BL2.x},${BL2.y}`} fill={woodFront} />
                <polygon points={`${BR.x},${BR.y} ${TR.x},${TR.y} ${TR2.x},${TR2.y} ${BR2.x},${BR2.y}`} fill={woodSide} />
                <polygon points={`${TL.x},${TL.y} ${TR.x},${TR.y} ${BR.x},${BR.y} ${BL.x},${BL.y}`} fill={woodFace} />
                {grainLines.map((g, i) => (
                    <line key={i} x1={g.p1.x} y1={g.p1.y} x2={g.p2.x} y2={g.p2.y} stroke={woodDark} strokeWidth="1" opacity="0.45" />
                ))}
                <polygon points={`${TL.x},${TL.y} ${TR.x},${TR.y} ${BR.x},${BR.y} ${BL.x},${BL.y}`} fill="none" stroke="#7a5520" strokeWidth="1.5" />

                {/* Label LARG */}
                <text x={TL.x - 10} y={TL.y + (BL.y - TL.y) * 0.45} textAnchor="end" fill="white" fontSize="16" fontWeight="bold">LARG</text>

                {/* Pontos CABECEIRA com cor por tolerância */}
                {cabPts.map((pt, i) => {
                    const val = pontosCab[i];
                    const cor = val > 0 ? getCorPonto(val) : 'white';
                    const lx = pt.x - 12, ly = pt.y - 28;
                    return (
                        <g key={i}>
                            <line x1={pt.x} y1={pt.y} x2={lx} y2={ly} stroke={cor} strokeWidth="1.5" />
                            <text x={lx} y={ly - 5} textAnchor="middle" fill={cor} fontSize="15" fontWeight="bold">{fmt(val)}</text>
                        </g>
                    );
                })}

                {/* Pontos LARGURA */}
                {largPts.map((pt, i) => {
                    const val = pontosLarg[i];
                    const lx = pt.x + 30, ly = pt.y - 8;
                    return (
                        <g key={i}>
                            <line x1={pt.x} y1={pt.y} x2={lx} y2={ly} stroke="white" strokeWidth="1.5" />
                            <text x={lx + 4} y={ly + 5} textAnchor="start" fill="white" fontSize="15" fontWeight="bold">{fmt(val)}</text>
                        </g>
                    );
                })}

                {/* ESP MÍN / MED / MÁX */}
                <line x1={BR.x} y1={BR.y + thick + 32} x2={BR.x + 80} y2={BR.y + thick + 32} stroke="#94a3b8" strokeWidth="1" />
                {[0, 40, 80].map(dx => (
                    <line key={dx} x1={BR.x + dx} y1={BR.y + thick + 28} x2={BR.x + dx} y2={BR.y + thick + 36} stroke="#94a3b8" strokeWidth="1" />
                ))}
                <text x={BR.x + 40} y={BR.y + thick + 20} textAnchor="middle" fill="white" fontSize="14" fontWeight="bold">ESP</text>
                <text x={BR.x}      y={BR.y + thick + 52} textAnchor="middle" fill="#94a3b8" fontSize="12">MÍN</text>
                <text x={BR.x + 40} y={BR.y + thick + 52} textAnchor="middle" fill="#94a3b8" fontSize="12">MED</text>
                <text x={BR.x + 80} y={BR.y + thick + 52} textAnchor="middle" fill="#94a3b8" fontSize="12">MÁX</text>
                <text x={BR.x}      y={BR.y + thick + 70} textAnchor="middle" fill="white" fontSize="16" fontWeight="bold">{fmt(espMin)}</text>
                <text x={BR.x + 40} y={BR.y + thick + 70} textAnchor="middle" fill="white" fontSize="16" fontWeight="bold">{fmt(espMed)}</text>
                <text x={BR.x + 80} y={BR.y + thick + 70} textAnchor="middle" fill="white" fontSize="16" fontWeight="bold">{fmt(espMax)}</text>

                {/* LARG MÍN / MED / MÁX */}
                <line x1={TL.x - 70} y1={TL.y + 10} x2={TL.x - 70} y2={TL.y + 50} stroke="#94a3b8" strokeWidth="1" />
                {[0, 20, 40].map(dy => (
                    <line key={dy} x1={TL.x - 74} y1={TL.y + 10 + dy} x2={TL.x - 66} y2={TL.y + 10 + dy} stroke="#94a3b8" strokeWidth="1" />
                ))}
                <text x={TL.x - 80} y={TL.y + 8}  textAnchor="end" fill="#94a3b8" fontSize="11">MÍN</text>
                <text x={TL.x - 80} y={TL.y + 28} textAnchor="end" fill="#94a3b8" fontSize="11">MED</text>
                <text x={TL.x - 80} y={TL.y + 48} textAnchor="end" fill="#94a3b8" fontSize="11">MÁX</text>
                <text x={TL.x - 54} y={TL.y + 8}  textAnchor="start" fill="white" fontSize="14" fontWeight="bold">{fmt(largMin)}</text>
                <text x={TL.x - 54} y={TL.y + 28} textAnchor="start" fill="white" fontSize="14" fontWeight="bold">{fmt(largMed)}</text>
                <text x={TL.x - 54} y={TL.y + 48} textAnchor="start" fill="white" fontSize="14" fontWeight="bold">{fmt(largMax)}</text>

                {/* TEMP */}
                <text x={TL.x - 30} y={BL2.y + 36} fill="white" fontSize="14" fontWeight="bold">MÁX TEMP — {fmt(tempMax)}</text>
                <text x={TL.x - 30} y={BL2.y + 56} fill="white" fontSize="14" fontWeight="bold">MÍN TEMP — {fmt(tempMin)}</text>
            </svg>
        </div>
    );
}