import React, { useState, useMemo } from 'react';
import { X, Thermometer, Ruler, Maximize2, Spline, Activity, Gauge as GaugeIcon, TrendingUp, Layers, Cog } from 'lucide-react';
import IndicadorEspessura from './IndicadorEspessura';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { motion } from 'framer-motion';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend
} from 'recharts';

const TORNOS = ['BENECK 1', 'BENECK 2', 'PET 1', 'PET 2', 'PET 5', 'TORNO 6'];
const CORES = {
    'BENECK 1': { prim: '#6366f1', glow: 'rgba(99,102,241,0.35)' },
    'BENECK 2': { prim: '#06b6d4', glow: 'rgba(6,182,212,0.35)' },
    'PET 1':    { prim: '#f59e0b', glow: 'rgba(245,158,11,0.35)' },
    'PET 2':    { prim: '#ec4899', glow: 'rgba(236,72,153,0.35)' },
    'PET 5':    { prim: '#22c55e', glow: 'rgba(34,197,94,0.35)' },
    'TORNO 6':  { prim: '#a78bfa', glow: 'rgba(167,139,250,0.35)' },
};

function fmt(v, dec = 1) { return v != null && !isNaN(v) && v > 0 ? Number(v).toFixed(dec) : '—'; }

function ultimoRegistroComDados(folha) {
    if (!folha?.registros) return null;
    const regs = [...folha.registros].reverse();
    return regs.find(r => r.temp_minima > 0 || r.temp_maxima > 0 || r.esp_freq > 0 || r.larg_freq > 0) || regs[0] || null;
}

function resumoTorno(folhas) {
    return TORNOS.map(nome => {
        const folha = folhas.find(f => f.torno === nome && f.status === 'em_andamento');
        const reg = ultimoRegistroComDados(folha);
        return {
            nome,
            ativo: !!folha,
            folha,
            reg,
            turno: folha?.turno || '—',
            temp: reg ? (reg.temp_minima && reg.temp_maxima ? (reg.temp_minima + reg.temp_maxima) / 2 : reg.temp_maxima || reg.temp_minima || 0) : 0,
            tempMin: reg?.temp_minima || 0,
            tempMax: reg?.temp_maxima || 0,
            esp: reg?.esp_freq || 0,
            larg: reg?.larg_freq || 0,
            esquadro: reg?.esquadro || 0,
            totalRegistros: (folha?.registros || []).filter(r => r && (r.temp_minima || r.esp_freq || r.larg_freq)).length,
        };
    });
}

function Sparkline({ data, color, height = 28, width = 90 }) {
    if (!data || data.length < 2) return <div style={{ height, width }} className="flex items-center justify-center text-[9px] text-slate-600">—</div>;
    const min = Math.min(...data), max = Math.max(...data);
    const range = max - min || 1;
    const pts = data.map((v, i) => `${(i / (data.length - 1)) * width},${height - ((v - min) / range) * (height - 4) - 2}`);
    const d = 'M ' + pts.join(' L ');
    const area = d + ` L ${width},${height} L 0,${height} Z`;
    return (
        <svg width={width} height={height} className="overflow-visible">
            <defs>
                <linearGradient id={`spark-${color.replace('#','')}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity="0.4" />
                    <stop offset="100%" stopColor={color} stopOpacity="0" />
                </linearGradient>
            </defs>
            <path d={area} fill={`url(#spark-${color.replace('#','')})`} />
            <path d={d} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

function RadialGauge({ label, value, min, max, unit, color, icon: Icon }) {
    const safeMax = max > min ? max : min + 1;
    const pct = Math.min(1, Math.max(0, (value - min) / (safeMax - min)));
    const angle = pct * 270;
    const toRad = deg => (deg * Math.PI) / 180;
    const r = 52, cx = 60, cy = 60;
    const startA = 135;
    const polar = (deg, rad) => ({ x: cx + rad * Math.cos(toRad(deg)), y: cy + rad * Math.sin(toRad(deg)) });
    const arc = (a0, a1, rad) => {
        const p0 = polar(a0, rad), p1 = polar(a1, rad);
        const large = a1 - a0 > 180 ? 1 : 0;
        return `M ${p0.x} ${p0.y} A ${rad} ${rad} 0 ${large} 1 ${p1.x} ${p1.y}`;
    };
    return (
        <div className="flex flex-col items-center">
            <div className="relative" style={{ width: 120, height: 120 }}>
                <svg width="120" height="120" viewBox="0 0 120 120">
                    <path d={arc(startA, startA + 270, r)} fill="none" stroke="#2a2d5a" strokeWidth="10" strokeLinecap="round" />
                    {pct > 0 && (
                        <motion.path
                            d={arc(startA, startA + angle, r)} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
                            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, ease: 'easeOut' }}
                            style={{ filter: `drop-shadow(0 0 6px ${color}88)` }}
                        />
                    )}
                    <text x={cx} y={cy - 2} textAnchor="middle" fill="white" fontSize="20" fontWeight="800">{fmt(value, 0)}</text>
                    <text x={cx} y={cy + 14} textAnchor="middle" fill="#8899bb" fontSize="9" fontWeight="600">{unit}</text>
                </svg>
                <div className="absolute -top-1 -right-1 p-1 rounded-full" style={{ background: color + '22', border: `1px solid ${color}55` }}>
                    {Icon && <Icon className="w-3 h-3" style={{ color }} />}
                </div>
            </div>
            <p className="text-[10px] text-slate-300 font-bold uppercase tracking-wide text-center leading-tight mt-1">{label}</p>
        </div>
    );
}

function StatPill({ icon: Icon, label, value, sub, color }) {
    return (
        <div className="flex items-center gap-2 rounded-xl px-3 py-2" style={{ background: '#1a1d4a', border: `1px solid ${color}33` }}>
            <div className="p-1.5 rounded-lg" style={{ background: color + '22' }}><Icon className="w-3.5 h-3.5" style={{ color }} /></div>
            <div>
                <p className="text-[9px] text-slate-400 uppercase tracking-wider leading-none">{label}</p>
                <p className="text-sm font-bold text-white leading-tight">{value} <span className="text-[9px] text-slate-400 font-normal">{sub}</span></p>
            </div>
        </div>
    );
}

export default function DashboardQualidadeLaminacao({ folhas = [], folhaAtual, onClose }) {
    const [tornoSel, setTornoSel] = useState(folhaAtual?.torno || folhas.find(f => f.status === 'em_andamento')?.torno || 'BENECK 1');

    const resumos = useMemo(() => resumoTorno(folhas), [folhas]);
    const resumoSel = resumos.find(r => r.nome === tornoSel) || resumos[0];
    const folhaSel = resumoSel?.folha;

    const serie = useMemo(() => {
        if (!folhaSel?.registros) return [];
        return folhaSel.registros.filter(r => r && r.hora).map(r => ({
            hora: r.hora,
            temp: r.temp_maxima || r.temp_minima || null,
            tempMin: r.temp_minima || null,
            espessura: r.esp_freq || null,
            largura: r.larg_freq || null,
            esquadro: r.esquadro || null,
        }));
    }, [folhaSel]);

    const radarData = useMemo(() => resumos.map(r => ({
        torno: r.nome.split(' ')[0],
        Temp: r.temp || 0,
        Espessura: r.esp || 0,
        Largura: r.larg || 0,
    })), [resumos]);

    const cor = CORES[tornoSel] || CORES['BENECK 1'];
    const dataFormatada = folhaSel?.data ? (() => { try { return format(new Date(folhaSel.data + 'T12:00:00'), 'dd/MM/yyyy', { locale: ptBR }); } catch { return folhaSel.data; } })() : '—';

    const tornosAtivos = resumos.filter(r => r.ativo).length;
    const mediaTemp = resumos.filter(r => r.temp > 0).reduce((s, r) => s + r.temp, 0) / (resumos.filter(r => r.temp > 0).length || 1);
    const mediaEsp = resumos.filter(r => r.esp > 0).reduce((s, r) => s + r.esp, 0) / (resumos.filter(r => r.esp > 0).length || 1);
    const mediaLarg = resumos.filter(r => r.larg > 0).reduce((s, r) => s + r.larg, 0) / (resumos.filter(r => r.larg > 0).length || 1);

    return (
        <div className="fixed inset-0 z-[120] flex flex-col overflow-hidden" style={{ background: 'linear-gradient(160deg,#0b0d2b 0%,#12143a 50%,#0e1030 100%)' }}>
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-[#2a2d5a]" style={{ background: 'rgba(14,16,48,0.9)', backdropFilter: 'blur(8px)' }}>
                <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl" style={{ background: 'linear-gradient(135deg,#6366f1,#ec4899)' }}>
                        <Activity className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h2 className="text-base font-black text-white tracking-widest uppercase leading-none">CENTRAL DE MONITORAMENTO</h2>
                        <p className="text-[10px] text-slate-400 mt-0.5">Qualidade da Laminadora · Tempo Real</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <div className="text-right">
                        <p className="text-[9px] text-slate-400 uppercase tracking-wider">Tornos Ativos</p>
                        <p className="text-lg font-black text-emerald-400 leading-none">{tornosAtivos}<span className="text-slate-500 text-sm font-normal">/{TORNOS.length}</span></p>
                    </div>
                    <div className="w-px h-8 bg-[#2a2d5a]" />
                    <div className="text-right">
                        <p className="text-[9px] text-slate-400 uppercase tracking-wider">Data</p>
                        <p className="text-sm font-bold text-white leading-none">{dataFormatada}</p>
                    </div>
                    <button onClick={onClose} style={{ minHeight: 'unset', minWidth: 'unset' }}
                        className="p-2 rounded-lg bg-red-900/40 hover:bg-red-700/70 text-red-300 transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* Tiles dos 6 tornos */}
            <div className="grid grid-cols-6 gap-3 px-5 pt-4">
                {resumos.map(r => {
                    const c = CORES[r.nome];
                    const sel = r.nome === tornoSel;
                    return (
                        <motion.button
                            key={r.nome}
                            onClick={() => setTornoSel(r.nome)}
                            whileHover={{ scale: 1.03, y: -2 }}
                            whileTap={{ scale: 0.97 }}
                            className="relative text-left rounded-2xl p-3 overflow-hidden transition-all"
                            style={{
                                background: sel ? `linear-gradient(135deg, ${c.prim}33, ${c.prim}11)` : '#1a1d4a',
                                border: `1.5px solid ${sel ? c.prim : '#2a2d6a'}`,
                                boxShadow: sel ? `0 0 24px ${c.glow}` : 'none',
                            }}
                        >
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-1.5">
                                    <Cog className="w-3.5 h-3.5" style={{ color: c.prim }} />
                                    <span className="text-xs font-black text-white tracking-wide">{r.nome}</span>
                                </div>
                                <span className={`px-1.5 py-0.5 rounded-full text-[8px] font-bold uppercase ${r.ativo ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' : 'bg-slate-700/40 text-slate-500 border border-slate-600'}`}>
                                    {r.ativo ? '● ATIVO' : '○ PARADO'}
                                </span>
                            </div>
                            <div className="flex items-end justify-between">
                                <div className="space-y-0.5">
                                    <div className="flex items-center gap-1">
                                        <Thermometer className="w-3 h-3 text-slate-500" />
                                        <span className="text-[9px] text-slate-400">Temp</span>
                                        <span className="text-xs font-bold" style={{ color: c.prim }}>{fmt(r.temp, 0)}°</span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <Ruler className="w-3 h-3 text-slate-500" />
                                        <span className="text-[9px] text-slate-400">Esp</span>
                                        <span className="text-xs font-bold" style={{ color: c.prim }}>{fmt(r.esp, 1)}mm</span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <Maximize2 className="w-3 h-3 text-slate-500" />
                                        <span className="text-[9px] text-slate-400">Larg</span>
                                        <span className="text-xs font-bold" style={{ color: c.prim }}>{fmt(r.larg, 0)}mm</span>
                                    </div>
                                </div>
                                <Sparkline data={r.folha ? r.folha.registros.map(rr => rr.temp_maxima || rr.temp_minima || 0).filter(v => v > 0).slice(-12) : []} color={c.prim} />
                            </div>
                            <div className="mt-2 pt-2 border-t border-[#2a2d5a] flex items-center justify-between">
                                <span className="text-[8px] text-slate-500 uppercase">{r.turno === 'dia' ? '☀ Dia' : r.turno === 'noite' ? '🌙 Noite' : '—'}</span>
                                <span className="text-[9px] text-slate-400">{r.totalRegistros} regs</span>
                            </div>
                        </motion.button>
                    );
                })}
            </div>

            {/* Conteúdo principal */}
            <div className="flex-1 grid grid-cols-12 gap-3 px-5 py-4 overflow-hidden">
                {/* Tendências */}
                <div className="col-span-8 rounded-2xl p-4 flex flex-col overflow-hidden" style={{ background: '#1a1d4a', border: '1px solid #2a2d6a' }}>
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                            <TrendingUp className="w-4 h-4" style={{ color: cor.prim }} />
                            <h3 className="text-sm font-bold text-white">Tendência — {tornoSel}</h3>
                        </div>
                        <div className="flex items-center gap-3 text-[10px]">
                            <span className="flex items-center gap-1 text-slate-300"><span className="w-2 h-2 rounded-full" style={{ background: '#ef4444' }} /> Temp Máx</span>
                            <span className="flex items-center gap-1 text-slate-300"><span className="w-2 h-2 rounded-full" style={{ background: '#3b82f6' }} /> Temp Mín</span>
                            <span className="flex items-center gap-1 text-slate-300"><span className="w-2 h-2 rounded-full" style={{ background: '#a78bfa' }} /> Espessura</span>
                            <span className="flex items-center gap-1 text-slate-300"><span className="w-2 h-2 rounded-full" style={{ background: '#22d3ee' }} /> Largura</span>
                        </div>
                    </div>
                    <div className="flex-1 min-h-0">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={serie} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="gTempMaxL" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#ef4444" stopOpacity="0.5" />
                                        <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#2a2d5a" />
                                <XAxis dataKey="hora" stroke="#64748b" fontSize={10} tickLine={false} />
                                <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                                <Tooltip contentStyle={{ background: '#0e1030', border: '1px solid #2a2d6a', borderRadius: 8, fontSize: 11 }} labelStyle={{ color: '#fff' }} itemStyle={{ color: '#cbd5e1' }} />
                                <Area type="monotone" dataKey="temp" name="Temp Máx (°C)" stroke="#ef4444" strokeWidth={2} fill="url(#gTempMaxL)" connectNulls dot={false} />
                                <Area type="monotone" dataKey="tempMin" name="Temp Mín (°C)" stroke="#3b82f6" strokeWidth={1.5} fill="none" connectNulls dot={false} />
                                <Area type="monotone" dataKey="espessura" name="Espessura (mm)" stroke="#a78bfa" strokeWidth={2} fill="none" connectNulls dot={false} />
                                <Area type="monotone" dataKey="largura" name="Largura (mm)" stroke="#22d3ee" strokeWidth={1.5} fill="none" connectNulls dot={false} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Gauges do torno selecionado */}
                <div className="col-span-4 rounded-2xl p-4 flex flex-col" style={{ background: '#1a1d4a', border: `1px solid ${cor.prim}55` }}>
                    <div className="flex items-center gap-2 mb-3">
                        <GaugeIcon className="w-4 h-4" style={{ color: cor.prim }} />
                        <h3 className="text-sm font-bold text-white">Indicadores Atuais</h3>
                    </div>
                    <div className="grid grid-cols-2 gap-2 flex-1 content-center">
                        <RadialGauge label="Temperatura" value={resumoSel?.temp || 0} min={0} max={Math.max((resumoSel?.tempMax || 0) * 1.5, 120)} unit="°C" color="#ef4444" icon={Thermometer} />
                        <RadialGauge label="Espessura" value={resumoSel?.esp || 0} min={0} max={Math.max((resumoSel?.esp || 0) * 2, 4)} unit="mm" color="#a78bfa" icon={Ruler} />
                        <RadialGauge label="Largura" value={resumoSel?.larg || 0} min={0} max={Math.max((resumoSel?.larg || 0) * 1.5, 2000)} unit="mm" color="#22d3ee" icon={Maximize2} />
                        <RadialGauge label="Esquadro" value={resumoSel?.esquadro || 0} min={0} max={Math.max((resumoSel?.esquadro || 0) * 2, 5)} unit="mm" color="#f59e0b" icon={Spline} />
                    </div>
                    <div className="grid grid-cols-2 gap-2 mt-3">
                        <StatPill icon={Activity} label="Registros (agora)" value={resumoSel?.totalRegistros || 0} color={cor.prim} />
                        <StatPill icon={Thermometer} label="Faixa temp" value={`${fmt(resumoSel?.tempMin, 0)}-${fmt(resumoSel?.tempMax, 0)}`} color={cor.prim} />
                    </div>
                </div>
            </div>

            {/* Comparativo + KPIs globais */}
            <div className="grid grid-cols-12 gap-3 px-5 pb-4">
                <div className="col-span-4 rounded-2xl p-3" style={{ background: '#1a1d4a', border: '1px solid #2a2d6a' }}>
                    <div className="flex items-center gap-2 mb-1">
                        <Cog className="w-3.5 h-3.5 text-indigo-400" />
                        <h3 className="text-xs font-bold text-white">Comparativo entre Tornos</h3>
                    </div>
                    <ResponsiveContainer width="100%" height={140}>
                        <RadarChart data={radarData} outerRadius="70%">
                            <PolarGrid stroke="#2a2d5a" />
                            <PolarAngleAxis dataKey="torno" tick={{ fill: '#94a3b8', fontSize: 9 }} />
                            <PolarRadiusAxis tick={false} axisLine={false} />
                            <Radar name="Temp" dataKey="Temp" stroke="#ef4444" fill="#ef4444" fillOpacity={0.3} strokeWidth={1.5} />
                            <Radar name="Espessura" dataKey="Espessura" stroke="#a78bfa" fill="#a78bfa" fillOpacity={0.3} strokeWidth={1.5} />
                            <Radar name="Largura" dataKey="Largura" stroke="#22d3ee" fill="#22d3ee" fillOpacity={0.3} strokeWidth={1.5} />
                            <Legend wrapperStyle={{ fontSize: 9 }} />
                        </RadarChart>
                    </ResponsiveContainer>
                </div>
                <div className="col-span-3">
                    <IndicadorEspessura folha={folhaSel} />
                </div>
                <div className="col-span-5 grid grid-cols-2 gap-3">
                    {[
                        { icon: Cog, label: 'Tornos Ativos', value: `${tornosAtivos}/${TORNOS.length}`, color: '#22c55e', sub: 'em operação' },
                        { icon: Thermometer, label: 'Temp. Média', value: fmt(mediaTemp, 0), color: '#ef4444', sub: '°C' },
                        { icon: Ruler, label: 'Esp. Média', value: fmt(mediaEsp, 1), color: '#a78bfa', sub: 'mm' },
                        { icon: Maximize2, label: 'Larg. Média', value: fmt(mediaLarg, 0), color: '#22d3ee', sub: 'mm' },
                    ].map((k, i) => (
                        <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                            className="rounded-2xl p-3 flex flex-col justify-between" style={{ background: '#1a1d4a', border: `1px solid ${k.color}33` }}>
                            <div className="flex items-center justify-between">
                                <k.icon className="w-4 h-4" style={{ color: k.color }} />
                                <span className="text-[8px] text-slate-500 uppercase">global</span>
                            </div>
                            <div>
                                <p className="text-2xl font-black text-white leading-none">{k.value}<span className="text-xs text-slate-400 font-medium ml-1">{k.sub}</span></p>
                                <p className="text-[9px] text-slate-400 uppercase tracking-wider mt-1">{k.label}</p>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </div>
    );
}