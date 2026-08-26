import React, { useState, useMemo, useEffect } from 'react';
import { X, ChevronDown, Thermometer, Ruler, Droplets, Gauge as GaugeIcon, Activity, Wind, Layers, Zap, TrendingUp, Clock } from 'lucide-react';
import IndicadorEspessura from '@/components/laminacao/IndicadorEspessura';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    Area, AreaChart, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend
} from 'recharts';

const SECADORES = ['INDUMEC', 'OMECO 01', 'OMECO 02', 'FEZER'];

/* Extrai a espessura-alvo (mm) da descrição do material.
   Aceita "3,1mm COMPENSADO" e o formato "LARG x COMP x ESP" (ex.: 1,28x1,26x3,1). */
function extrairEspessuraAlvoMaterial(txt) {
    if (!txt) return null;
    let m = txt.match(/(\d+(?:[.,]\d+)?)\s*mm/i);
    if (m) {
        const v = parseFloat(m[1].replace(',', '.'));
        if (!isNaN(v) && v > 0) return v;
    }
    const partes = String(txt).split(/\s*x\s*/i);
    if (partes.length >= 3) {
        const v = parseFloat(partes[2].replace(',', '.').trim());
        if (!isNaN(v) && v > 0) return v;
    }
    return null;
}

/* Classifica o material como CAPA ou MIOLO COLA a partir do primeiro valor
   (largura) da descrição. Ex.: "2,52x1,28x3,1mm" -> CAPA; "1,28x1,26x3,1mm" -> MIOLO COLA. */
function classificarMaterial(material) {
    if (!material) return null;
    const partes = String(material).split(/\s*x\s*/i);
    if (partes.length === 0) return null;
    const larg = parseFloat(partes[0].replace(',', '.').trim());
    if (isNaN(larg) || larg <= 0) return null;
    // Largura 2,91 no início da descrição => Miolo Cola 90 ("noventinha")
    let tipo;
    if (Math.abs(larg - 2.91) < 0.02) tipo = 'MIOLO COLA 90';
    else tipo = larg >= 1.8 ? 'CAPA' : 'MIOLO COLA';
    return { tipo, texto: String(material).trim().toUpperCase() };
}
const CORES = {
    'INDUMEC':   { prim: '#6366f1', sec: '#818cf8', glow: 'rgba(99,102,241,0.35)' },
    'OMECO 01':  { prim: '#06b6d4', sec: '#22d3ee', glow: 'rgba(6,182,212,0.35)' },
    'OMECO 02':  { prim: '#f59e0b', sec: '#fbbf24', glow: 'rgba(245,158,11,0.35)' },
    'FEZER':     { prim: '#ec4899', sec: '#f472b6', glow: 'rgba(236,72,153,0.35)' },
};

function fmt(v, dec = 1) { return v != null && !isNaN(v) && v > 0 ? Number(v).toFixed(dec) : '—'; }

/* Último registro com dados relevantes de uma folha */
function ultimoRegistroComDados(folha) {
    if (!folha?.registros) return null;
    const regs = [...folha.registros].reverse();
    return regs.find(r =>
        r.temp_minima > 0 || r.temp_maxima > 0 ||
        r.esp_freq > 0 || r.umidade_real > 0 ||
        r.umidade_predominante > 0 || r.vel_final > 0 ||
        r.comp > 0 || r.comp2 > 0 ||
        r.larg_freq > 0 || r.larg_minima > 0 || r.larg_maxima > 0
    ) || regs[0] || null;
}

/* Umidade predominante extraída da aba Largura/Umidade (conferencia_laminas.umidade_01..10).
   Os campos umidade_real/umidade_predominante do registro não são persistidos
   (são derivados em TabelaPrincipal via calcularDerivados), então o dashboard
   precisa ler diretamente da conferência. */
function umidadePredominanteConferencia(folha) {
    const confs = (folha?.conferencia_laminas || []).slice().reverse();
    const row = confs.find(c =>
        Array.from({ length: 10 }, (_, i) => parseFloat(c?.[`umidade_${String(i + 1).padStart(2, '0')}`])).some(v => v > 0)
    );
    if (!row) return 0;
    const vals = Array.from({ length: 10 }, (_, i) => parseFloat(row[`umidade_${String(i + 1).padStart(2, '0')}`])).filter(v => v > 0);
    const contagem = {};
    vals.forEach(v => { const k = v.toFixed(2); contagem[k] = (contagem[k] || 0) + 1; });
    return parseFloat(Object.entries(contagem).sort((a, b) => b[1] - a[1])[0][0]);
}

/* Resumo por secador */
function resumoSecador(folhas, folhaAtual) {
    return SECADORES.map(nome => {
        const folha = folhas.find(f => f.secador === nome && f.status === 'em_andamento')
            || (folhaAtual && folhaAtual.secador === nome ? folhaAtual : undefined);
        const reg = ultimoRegistroComDados(folha);
        // Último registro com largura preenchida (pode ser diferente do último com temp/umidade)
        const regLarg = (folha?.registros || []).slice().reverse().find(r => r && (r.larg_freq > 0 || r.larg_minima > 0 || r.larg_maxima > 0)) || reg;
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
            espFreq: reg?.esp_freq || 0,
            comp: reg?.comp || 0,
            comp2: reg?.comp2 || 0,
            largFreq: regLarg?.larg_freq || 0,
            largMin: regLarg?.larg_minima || 0,
            largMax: regLarg?.larg_maxima || 0,
            umidade: reg?.umidade_real || reg?.umidade_predominante || umidadePredominanteConferencia(folha) || reg?.umidades || 0,
            vel: reg?.vel_final || reg?.vel_calculada || 0,
            pacotes: reg?.contagem_pacotes || 0,
            totalPacotes: (folha?.registros || []).reduce((s, r) => s + (r.contagem_pacotes || 0), 0),
            totalRegistros: (folha?.registros || []).filter(r => r && (r.temp_minima || r.esp_freq || r.umidade_real)).length,
            mediaUmidades: (() => {
                const vals = (folha?.registros || []).filter(r => r && r.umidades > 0).map(r => r.umidades);
                return vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : 0;
            })(),
        };
    });
}

/* Sparkline mini SVG */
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

/* Gauge radial moderno */
function RadialGauge({ label, value, min, max, unit, color, icon: Icon, dec = 0, comma = false }) {
    const safeMax = max > min ? max : min + 1;
    const pct = Math.min(1, Math.max(0, (value - min) / (safeMax - min)));
    const angle = pct * 270;
    const toRad = deg => (deg * Math.PI) / 180;
    const r = 52, cx = 60, cy = 60;
    const startA = 135, endA = 405;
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
                    <path d={arc(startA, endA, r)} fill="none" stroke="#2a2d5a" strokeWidth="10" strokeLinecap="round" />
                    {pct > 0 && (
                        <motion.path
                            d={arc(startA, startA + angle, r)} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
                            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, ease: 'easeOut' }}
                            style={{ filter: `drop-shadow(0 0 6px ${color}88)` }}
                        />
                    )}
                    <text x={cx} y={cy - 2} textAnchor="middle" fill="white" fontSize="20" fontWeight="800">{comma ? fmt(value, dec).replace('.', ',') : fmt(value, dec)}</text>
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

export default function DashboardQualidadeSecador({ folhas = [], folhaAtual, onClose }) {
    const [secadorSel, setSecadorSel] = useState(folhaAtual?.secador || folhas.find(f => f.status === 'em_andamento')?.secador || 'INDUMEC');
    const [horaSel, setHoraSel] = useState(null);

    // Reset do horário selecionado ao trocar de secador
    useEffect(() => { setHoraSel(null); }, [secadorSel]);

    const resumos = useMemo(() => resumoSecador(folhas, folhaAtual), [folhas, folhaAtual]);
    const resumoSel = resumos.find(r => r.nome === secadorSel) || resumos[0];
    const folhaSel = resumoSel?.folha;

    // Lista das conferências com lâminas preenchidas + horário (para o seletor suspenso)
    const conferenciasComHora = useMemo(() => {
        if (!folhaSel?.conferencia_laminas) return [];
        return folhaSel.conferencia_laminas
            .map((c, i) => {
                const temDados = c && Array.from({ length: 20 }, (_, k) => c[`lamina_${String(k + 1).padStart(2, '0')}`]).some(v => v > 0);
                return { i, hora: c?.hora || `Entrada ${i + 1}`, temDados };
            })
            .filter(x => x.temDados);
    }, [folhaSel]);

    // Entrada da conferência: selecionada pelo horário (dropdown) ou a mais recente
    const conferenciaEntry = useMemo(() => {
        if (!folhaSel?.conferencia_laminas) return null;
        const entradas = folhaSel.conferencia_laminas;
        const idxComDados = conferenciasComHora.map(x => x.i);
        if (!idxComDados.length) return entradas[entradas.length - 1] || null;
        if (horaSel != null) {
            const idx = parseInt(horaSel, 10);
            if (!isNaN(idx) && entradas[idx]) return entradas[idx];
        }
        return entradas[idxComDados[idxComDados.length - 1]] || null;
    }, [folhaSel, conferenciasComHora, horaSel]);

    // Série da última conferência da aba Config. Lâminas: plota os 20 pontos
    // individuais de espessura (lâminas) + 10 de umidade + 10 de largura.
    // Efeito "batimento cardíaco": linha o mais reta possível = boa frequência.
    const serie = useMemo(() => {
        const entry = conferenciaEntry;
        if (!entry) return [];
        return Array.from({ length: 20 }, (_, i) => {
            const idx = String(i + 1).padStart(2, '0');
            const esp = entry[`lamina_${idx}`];
            const umid = i < 10 ? entry[`umidade_${idx}`] : null;
            const larg = i < 10 ? entry[`largura_${idx}`] : null;
            return {
                ponto: String(i + 1),
                espessura: esp > 0 ? esp : null,
                umidade: umid > 0 ? umid : null,
                largura: larg > 0 ? larg : null,
            };
        });
    }, [conferenciaEntry]);

    const tempSeries = serie.map(s => s.temp).filter(v => v != null && v > 0);
    const umidSeries = serie.map(s => s.umidade).filter(v => v != null && v > 0);
    const velSeries = serie.map(s => s.vel).filter(v => v != null && v > 0);

    // Série de umidade espalhada nos mesmos 20 pontos do gráfico de espessura
    // (cada leitura de umidade é duplicada em 2 pontos consecutivos) para que o
    // gráfico de umidade fique com a mesma largura/proporção do de espessura.
    const umidadeSerie = useMemo(() => {
        const vals = serie.map(s => s.umidade).filter(v => v != null && v > 0);
        if (!vals.length) return [];
        return Array.from({ length: 20 }, (_, i) => {
            const idx = Math.min(Math.floor(i / 2), vals.length - 1);
            return { ponto: String(i + 1), umidade: vals[idx] };
        });
    }, [serie]);

    // Radar data (média por secador)
    const radarData = useMemo(() => {
        return resumos.map(r => ({
            secador: r.nome.split(' ')[0],
            Temp: r.temp || 0,
            Umidade: r.umidade || 0,
            Espessura: r.esp || 0,
        }));
    }, [resumos]);

    const cor = CORES[secadorSel] || CORES['INDUMEC'];
    const dataFormatada = folhaSel?.data ? (() => { try { return format(new Date(folhaSel.data + 'T12:00:00'), 'dd/MM/yyyy', { locale: ptBR }); } catch { return folhaSel.data; } })() : '—';

    // Espessura-alvo (mm) — lê do material da linha da conferência plotada;
    // se a linha não tiver material, cai no Material 1 do cabeçalho da folha.
    const espessuraAlvo = (() => {
        const alvoLinha = extrairEspessuraAlvoMaterial(conferenciaEntry?.material);
        if (alvoLinha) return alvoLinha;
        const mcs = folhaSel?.materiais_clientes;
        if (Array.isArray(mcs)) {
            for (const mc of mcs) {
                const v = extrairEspessuraAlvoMaterial(mc?.material);
                if (v) return v;
            }
        }
        return null;
    })();
    const corEspGrafico = (v) => {
        if (!espessuraAlvo || !v || v <= 0) return '#cbd5e1';
        const diff = Math.abs(v - espessuraAlvo);
        if (diff < 0.05) return '#22c55e';
        if (diff < 0.15) return '#eab308';
        return '#ef4444';
    };

    const totalPacotesHoje = resumos.reduce((s, r) => s + (r.totalPacotes || 0), 0);
    const secadoresAtivos = resumos.filter(r => r.ativo).length;
    const mediaTemp = resumos.filter(r => r.temp > 0).reduce((s, r) => s + r.temp, 0) / (resumos.filter(r => r.temp > 0).length || 1);
    const mediaUmid = resumos.filter(r => r.umidade > 0).reduce((s, r) => s + r.umidade, 0) / (resumos.filter(r => r.umidade > 0).length || 1);

    return (
        <div className="fixed inset-0 z-[120] flex flex-col overflow-hidden" style={{ background: 'linear-gradient(160deg,#0b0d2b 0%,#12143a 50%,#0e1030 100%)' }}>
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-[#2a2d5a]" style={{ background: 'rgba(14,16,48,0.9)', backdropFilter: 'blur(8px)' }}>
                <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl" style={{ background: 'linear-gradient(135deg,#6366f1,#06b6d4)' }}>
                        <Activity className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h2 className="text-base font-black text-white tracking-widest uppercase leading-none">CENTRAL DE MONITORAMENTO</h2>
                        <p className="text-[10px] text-slate-400 mt-0.5">Qualidade do Secador · Tempo Real</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <div className="text-right">
                        <p className="text-[9px] text-slate-400 uppercase tracking-wider">Secadores Ativos</p>
                        <p className="text-lg font-black text-emerald-400 leading-none">{secadoresAtivos}<span className="text-slate-500 text-sm font-normal">/{SECADORES.length}</span></p>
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

            {/* Tiles dos 4 secadores */}
            <div className="grid grid-cols-4 gap-3 px-5 pt-4">
                {resumos.map(r => {
                    const c = CORES[r.nome];
                    const sel = r.nome === secadorSel;
                    return (
                        <motion.button
                            key={r.nome}
                            onClick={() => setSecadorSel(r.nome)}
                            whileHover={{ scale: 1.02, y: -2 }}
                            whileTap={{ scale: 0.98 }}
                            className="relative text-left rounded-2xl p-3 overflow-hidden transition-all"
                            style={{
                                background: sel ? `linear-gradient(135deg, ${c.prim}33, ${c.prim}11)` : '#1a1d4a',
                                border: `1.5px solid ${sel ? c.prim : '#2a2d6a'}`,
                                boxShadow: sel ? `0 0 24px ${c.glow}` : 'none',
                            }}
                        >
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-1.5">
                                    <Wind className="w-3.5 h-3.5" style={{ color: c.prim }} />
                                    <span className="text-base font-black text-white tracking-wide">{r.nome}</span>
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
                                        <Droplets className="w-3 h-3 text-slate-500" />
                                        <span className="text-[9px] text-slate-400">Umid</span>
                                        <span className="text-xs font-bold" style={{ color: c.prim }}>{fmt(r.umidade, 1)}%</span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <Layers className="w-3 h-3 text-slate-500" />
                                        <span className="text-[9px] text-slate-400">Esp</span>
                                        <span className="text-xs font-bold" style={{ color: c.prim }}>{fmt(r.esp, 1)}mm</span>
                                    </div>
                                </div>
                                <Sparkline data={r.folha ? r.folha.registros.map(rr => rr.temp_maxima || rr.temp_minima || 0).filter(v => v > 0).slice(-12) : []} color={c.prim} />
                            </div>
                            <div className="mt-2 pt-2 border-t border-[#2a2d5a] flex items-center justify-between">
                                <span className="text-[8px] text-slate-500 uppercase">{r.turno === 'dia' ? '☀ Dia' : r.turno === 'noite' ? '🌙 Noite' : '—'}</span>
                                <span className="text-[9px] text-slate-400">{r.totalPacotes} pacotes</span>
                            </div>
                        </motion.button>
                    );
                })}
            </div>

            {/* Conteúdo principal */}
            <div className="flex-1 grid grid-cols-12 gap-3 px-5 py-4 overflow-hidden">
                {/* Coluna esquerda — Gráfico de tendências */}
                <div className="col-span-8 rounded-2xl p-4 flex flex-col overflow-hidden" style={{ background: '#1a1d4a', border: '1px solid #2a2d6a' }}>
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                            <TrendingUp className="w-4 h-4" style={{ color: cor.prim }} />
                            <div>
                                <h3 className="text-base font-bold text-white leading-none">Análise da Variação de Espessura - SECADOR {secadorSel}</h3>
                                <p className="text-[11px] text-slate-400 mt-0.5">Config. Lâminas · 20 pontos · linha reta = frequência boa</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            {/* Seletor suspenso de horários dos lançamentos do dia */}
                            <div className="flex items-center gap-2">
                                <Clock className="w-3.5 h-3.5 text-slate-400" />
                                <select
                                    value={horaSel != null ? String(horaSel) : ''}
                                    onChange={(e) => setHoraSel(e.target.value ? parseInt(e.target.value, 10) : null)}
                                    className="bg-[#0e1030] text-white text-xs font-semibold border border-[#2a2d6a] rounded-lg px-2 py-1.5 outline-none focus:border-indigo-400 cursor-pointer"
                                    disabled={conferenciasComHora.length === 0}
                                >
                                    <option value="">Mais recente</option>
                                    {conferenciasComHora.map(x => (
                                        <option key={x.i} value={String(x.i)}>{x.hora}</option>
                                    ))}
                                </select>
                            </div>
                            <span className="flex items-center gap-1 text-slate-300 text-[10px]"><span className="w-2 h-2 rounded-full" style={{ background: '#a78bfa' }} /> Espessura</span>
                        </div>
                    </div>
                    <div className="flex-1 min-h-0 flex flex-col gap-2">
                        {/* Gráfico de Espessura */}
                        <div className="flex-1 min-h-0">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={serie} margin={{ top: 22, right: 10, left: -20, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="gEsp" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.5" />
                                            <stop offset="100%" stopColor="#a78bfa" stopOpacity="0" />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#2a2d5a" />
                                    <XAxis dataKey="ponto" stroke="#64748b" fontSize={9} tickLine={false} unit="ª" />
                                    <YAxis stroke="#64748b" fontSize={10} tickLine={false} padding={{ top: 18, bottom: 8 }} />
                                    <Tooltip contentStyle={{ background: '#0e1030', border: '1px solid #2a2d6a', borderRadius: 8, fontSize: 11 }} labelStyle={{ color: '#fff' }} itemStyle={{ color: '#cbd5e1' }} labelFormatter={(v) => `Ponto ${v}`} />
                                    <Area type="linear" dataKey="espessura" name="Espessura (mm)" stroke="#a78bfa" strokeWidth={2} fill="url(#gEsp)" connectNulls
                                        dot={{ r: 3, fill: '#a78bfa' }}
                                        activeDot={{ r: 5 }}
                                        label={(props) => {
                                            const { x, y, value } = props;
                                            if (value == null) return null;
                                            return <text x={x} y={y - 8} fill={corEspGrafico(value)} fontSize={16} fontWeight={800} textAnchor="middle">{Number(value).toFixed(1).replace('.', ',')}</text>;
                                        }}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>

                        {/* Gráfico de Umidade */}
                        <div className="flex-1 min-h-0">
                            <div className="flex items-center gap-2 mb-1">
                                <Droplets className="w-3.5 h-3.5 text-cyan-400" />
                                <h4 className="text-base font-bold text-white leading-none">Monitoramento da Umidade</h4>
                                <p className="text-[10px] text-slate-400">mesmos 20 pontos</p>
                            </div>
                            <div className="h-[calc(100%-1.25rem)]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={umidadeSerie} margin={{ top: 18, right: 10, left: -20, bottom: 0 }}>
                                        <defs>
                                            <linearGradient id="gUmid" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.45" />
                                                <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#2a2d5a" />
                                        <XAxis dataKey="ponto" stroke="#64748b" fontSize={9} tickLine={false} unit="ª" />
                                        <YAxis stroke="#64748b" fontSize={10} tickLine={false} padding={{ top: 14, bottom: 8 }} />
                                        <Tooltip contentStyle={{ background: '#0e1030', border: '1px solid #2a2d6a', borderRadius: 8, fontSize: 11 }} labelStyle={{ color: '#fff' }} itemStyle={{ color: '#cbd5e1' }} labelFormatter={(v) => `Ponto ${v}`} />
                                        <Area type="linear" dataKey="umidade" name="Umidade" stroke="#22d3ee" strokeWidth={2} fill="url(#gUmid)" connectNulls
                                            dot={false}
                                            activeDot={{ r: 5 }}
                                            label={(props) => {
                                                const { x, y, value, index } = props;
                                                if (value == null || index % 2 !== 0) return null;
                                                return <text x={x} y={y - 7} fill="#67e8f9" fontSize={14} fontWeight={800} textAnchor="middle">{Number(value).toFixed(1).replace('.', ',')}</text>;
                                            }}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Coluna direita — Gauges do secador selecionado */}
                <div className="col-span-4 rounded-2xl p-4 flex flex-col" style={{ background: '#1a1d4a', border: `1px solid ${cor.prim}55` }}>
                    <div className="flex items-center gap-2 mb-3">
                        <GaugeIcon className="w-4 h-4" style={{ color: cor.prim }} />
                        <h3 className="text-sm font-bold text-white">Indicadores Atuais</h3>
                    </div>
                    {/* Medida do material da conferência (CAPA / MIOLO COLA) */}
                    {(() => {
                        const mat = conferenciaEntry?.material
                            || (Array.isArray(folhaSel?.materiais_clientes) && (folhaSel.materiais_clientes.find(mc => mc?.material)?.material));
                        const cls = classificarMaterial(mat);
                        if (!cls) return null;
                        const corTipo = cls.tipo === 'CAPA' ? '#a78bfa' : '#22d3ee';
                        return (
                            <div className="mb-3 rounded-lg px-3 py-2.5 flex flex-col items-center justify-center gap-1"
                                style={{ background: corTipo + '18', border: `1px solid ${corTipo}55` }}>
                                <span className="text-lg font-black uppercase tracking-widest leading-none" style={{ color: corTipo }}>
                                    {cls.tipo}
                                </span>
                                <span className="text-base font-bold text-white tracking-wide text-center">{cls.texto}</span>
                            </div>
                        );
                    })()}
                    <div className="grid grid-cols-2 gap-2 flex-1 content-center">
                        <RadialGauge label="Freq. Largura" value={resumoSel?.largFreq || 0} min={0} max={Math.max((resumoSel?.largMax || 0) * 1.1, 1.5)} unit="m" color="#ef4444" icon={Ruler} dec={3} comma />
                        <RadialGauge label="Largura Mín" value={resumoSel?.largMin || 0} min={0} max={Math.max((resumoSel?.largMax || 0) * 1.1, 1.5)} unit="m" color="#22d3ee" icon={Ruler} dec={3} comma />
                        <RadialGauge label="Largura Máx" value={resumoSel?.largMax || 0} min={0} max={Math.max((resumoSel?.largMax || 0) * 1.1, 1.5)} unit="m" color="#a78bfa" icon={Ruler} dec={3} comma />
                        <RadialGauge label="Umidades" value={resumoSel?.mediaUmidades || 0} min={0} max={20} unit="%" color="#f59e0b" icon={Droplets} dec={1} comma />
                    </div>
                    <div className="grid grid-cols-2 gap-2 mt-3">
                        <StatPill icon={Layers} label="Pacotes (agora)" value={resumoSel?.pacotes || 0} color={cor.prim} />
                        <StatPill icon={Activity} label="Total hoje" value={resumoSel?.totalPacotes || 0} color={cor.prim} />
                    </div>
                </div>
            </div>

            {/* Rodapé — Comparativo entre secadores + KPIs globais */}
            <div className="grid grid-cols-12 gap-3 px-5 pb-4">
                {/* Radar comparativo */}
                <div className="col-span-4 rounded-2xl p-3" style={{ background: '#1a1d4a', border: '1px solid #2a2d6a' }}>
                    <div className="flex items-center gap-2 mb-1">
                        <Wind className="w-3.5 h-3.5 text-indigo-400" />
                        <h3 className="text-xs font-bold text-white">Comparativo entre Secadores</h3>
                    </div>
                    <ResponsiveContainer width="100%" height={140}>
                        <RadarChart data={radarData} outerRadius="70%">
                            <PolarGrid stroke="#2a2d5a" />
                            <PolarAngleAxis dataKey="secador" tick={{ fill: '#94a3b8', fontSize: 9 }} />
                            <PolarRadiusAxis tick={false} axisLine={false} />
                            <Radar name="Espessura" dataKey="Espessura" stroke="#ef4444" fill="#ef4444" fillOpacity={0.3} strokeWidth={1.5} />
                            <Radar name="Umidade" dataKey="Umidade" stroke="#22d3ee" fill="#22d3ee" fillOpacity={0.3} strokeWidth={1.5} />
                            <Legend wrapperStyle={{ fontSize: 9 }} />
                        </RadarChart>
                    </ResponsiveContainer>
                </div>
                <div className="col-span-3">
                    <IndicadorEspessura folha={folhaSel} entry={conferenciaEntry} />
                </div>
                {/* KPIs globais */}
                <div className="col-span-5 grid grid-cols-2 gap-3">
                    {[
                        { icon: Wind, label: 'Secadores Ativos', value: `${secadoresAtivos}/${SECADORES.length}`, color: '#22c55e', sub: 'em operação' },
                        { icon: Thermometer, label: 'Temp. Média', value: fmt(mediaTemp, 0), color: '#ef4444', sub: '°C' },
                        { icon: Droplets, label: 'Umid. Média', value: fmt(mediaUmid, 1), color: '#22d3ee', sub: '%' },
                        { icon: Layers, label: 'Pacotes Hoje', value: totalPacotesHoje, color: '#a78bfa', sub: 'total' },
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