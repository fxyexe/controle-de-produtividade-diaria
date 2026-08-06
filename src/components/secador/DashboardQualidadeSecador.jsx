import React, { useState } from 'react';
import { X, ChevronDown } from 'lucide-react';
import { format } from 'date-fns';

/* ── Gauge SVG estilo semicírculo ── */
function Gauge({ label, value, min, max, color = '#3b82f6' }) {
    const safeMax = max > min ? max : min + 1;
    const pct = Math.min(1, Math.max(0, (value - min) / (safeMax - min)));
    const angle = -180 + pct * 180;
    const toRad = deg => (deg * Math.PI) / 180;
    const cx = 80, cy = 78, r = 60;
    const fillEnd = {
        x: cx + r * Math.cos(toRad(angle)),
        y: cy + r * Math.sin(toRad(angle)),
    };
    const largeArc = pct > 0.5 ? 1 : 0;
    const fmt = v => v != null && v > 0 ? Number(v).toFixed(1) : '0';

    return (
        <div className="flex flex-col items-center flex-1">
            <p className="text-[11px] text-white font-bold uppercase tracking-wide text-center leading-tight mb-1">{label}</p>
            <svg width="160" height="100" viewBox="0 0 160 100" className="w-full" style={{ maxWidth: 160 }}>
                {/* Track */}
                <path
                    d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
                    fill="none" stroke="#2d3a55" strokeWidth="14" strokeLinecap="round"
                />
                {/* Fill */}
                {pct > 0 && (
                    <path
                        d={`M ${cx - r} ${cy} A ${r} ${r} 0 ${largeArc} 1 ${fillEnd.x} ${fillEnd.y}`}
                        fill="none" stroke={color} strokeWidth="14" strokeLinecap="round"
                    />
                )}
                {/* Valor central */}
                <text x={cx} y={cy - 4} textAnchor="middle" fill="white" fontSize="22" fontWeight="bold">
                    {fmt(value)}
                </text>
                {/* Min / Max */}
                <text x={cx - r + 4} y={cy + 18} textAnchor="middle" fill="#8899bb" fontSize="11">{fmt(min)}</text>
                <text x={cx + r - 4} y={cy + 18} textAnchor="middle" fill="#8899bb" fontSize="11">{fmt(max)}</text>
            </svg>
        </div>
    );
}

export default function DashboardQualidadeSecador({ folha, onClose }) {
    const registros = folha.registros || [];

    // Datas disponíveis (apenas da folha atual — uma folha = um dia)
    const dataFolha = folha.data || format(new Date(), 'yyyy-MM-dd');
    const dataFormatada = (() => {
        try { return format(new Date(dataFolha + 'T12:00:00'), 'dd/MM/yyyy'); } catch { return dataFolha; }
    })();

    // Horas com dados relevantes
    const horasComDados = registros
        .filter(r =>
            r.temp_minima > 0 || r.temp_maxima > 0 ||
            r.esp_freq > 0 || r.esp_minima > 0 || r.esp_maxima > 0
        )
        .map(r => r.hora);

    const todasHoras = registros.map(r => r.hora);
    const [horaSel, setHoraSel] = useState(horasComDados[0] || todasHoras[0] || '00:00');

    const reg = registros.find(r => r.hora === horaSel) || {};

    // Calcular ranges para os gauges
    const tempMax = Math.max((reg.temp_maxima || 0) * 2, 50);
    const espMax = Math.max((reg.esp_maxima || 0) * 2, 4);

    const grupos = [
        {
            titulo: null,
            gauges: [
                { label: 'TEMPERATURA MÍNIMA', value: reg.temp_minima || 0, min: 0, max: tempMax, color: '#3b82f6' },
                { label: 'TEMPERATURA MÁXIMA', value: reg.temp_maxima || 0, min: 0, max: tempMax, color: '#3b82f6' },
            ]
        },
        {
            titulo: null,
            gauges: [
                { label: 'ESPESSURA DESEJADA', value: reg.esp_freq || 0, min: 0, max: espMax, color: '#3b82f6' },
                { label: 'MAIOR FREQUÊNCIA',   value: reg.esp_freq || 0, min: 0, max: espMax, color: '#3b82f6' },
            ]
        },
        {
            titulo: null,
            gauges: [
                { label: 'ESPESSURA MÍNIMA', value: reg.esp_minima || 0, min: 0, max: espMax, color: '#3b82f6' },
                { label: 'ESPESSURA MÁXIMA', value: reg.esp_maxima || 0, min: 0, max: espMax, color: '#3b82f6' },
            ]
        },
    ];

    return (
        <div className="fixed inset-0 z-50 flex flex-col overflow-hidden" style={{ background: '#12143a' }}>
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#2a2d5a]" style={{ background: '#0e1030' }}>
                <h2 className="text-xl font-black text-white tracking-widest uppercase">
                    CONTROLE DE QUALIDADE — SECADOR
                </h2>
                <div className="flex items-center gap-4">
                    {/* Seletor Data */}
                    <div className="flex flex-col items-start">
                        <span className="text-[10px] text-slate-400 uppercase tracking-widest mb-0.5">DATA</span>
                        <div className="relative">
                            <select
                                value={dataFolha}
                                disabled
                                className="appearance-none bg-[#1e2250] text-white text-sm font-semibold px-3 py-1.5 pr-7 rounded border border-[#3a3d7a] cursor-not-allowed"
                                style={{ minHeight: 'unset' }}
                            >
                                <option value={dataFolha}>{dataFormatada}</option>
                            </select>
                            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                    </div>
                    {/* Seletor Hora */}
                    <div className="flex flex-col items-start">
                        <span className="text-[10px] text-slate-400 uppercase tracking-widest mb-0.5">HORA</span>
                        <div className="relative">
                            <select
                                value={horaSel}
                                onChange={e => setHoraSel(e.target.value)}
                                className="appearance-none bg-[#1e2250] text-white text-sm font-semibold px-3 py-1.5 pr-7 rounded border border-[#3a3d7a]"
                                style={{ minHeight: 'unset' }}
                            >
                                {todasHoras.map(h => (
                                    <option key={h} value={h}>{h}</option>
                                ))}
                            </select>
                            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                    </div>
                    {/* Fechar */}
                    <button onClick={onClose} style={{ minHeight: 'unset', minWidth: 'unset' }}
                        className="p-2 rounded-lg bg-red-900/50 hover:bg-red-700/70 text-red-300 ml-2">
                        <X className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* Gauges */}
            <div className="flex-1 flex items-center justify-center p-6">
                <div className="grid grid-cols-3 gap-6 w-full max-w-5xl">
                    {grupos.map((grupo, gi) => (
                        <div key={gi}
                            className="rounded-2xl px-6 py-5 flex flex-col"
                            style={{ background: '#1a1d4a', border: '1px solid #2a2d6a' }}
                        >
                            <div className="flex justify-around gap-2">
                                {grupo.gauges.map((g, i) => (
                                    <Gauge key={i} {...g} />
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}