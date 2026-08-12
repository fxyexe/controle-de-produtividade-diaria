import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Wind, Loader2, Droplets, Thermometer, Gauge, Package, User } from 'lucide-react';
import { format } from 'date-fns';

const SECADORES = ['INDUMEC', 'OMECO 01', 'OMECO 02', 'FEZER'];

const CORES = {
    'INDUMEC': { prim: '#6366f1', glow: 'rgba(99,102,241,0.25)', bg: 'from-indigo-950/70 to-indigo-900/40', border: 'border-indigo-600/50' },
    'OMECO 01': { prim: '#06b6d4', glow: 'rgba(6,182,212,0.25)', bg: 'from-cyan-950/70 to-cyan-900/40', border: 'border-cyan-600/50' },
    'OMECO 02': { prim: '#f59e0b', glow: 'rgba(245,158,11,0.25)', bg: 'from-amber-950/70 to-amber-900/40', border: 'border-amber-600/50' },
    'FEZER': { prim: '#ec4899', glow: 'rgba(236,72,153,0.25)', bg: 'from-pink-950/70 to-pink-900/40', border: 'border-pink-600/50' },
};

function getBrasiliaInfo() {
    const agora = new Date();
    const data = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(agora);
    const horaStr = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hour12: false }).format(agora);
    return { data, hora: parseInt(horaStr, 10) };
}

function getDatasAtivas() {
    const { data, hora } = getBrasiliaInfo();
    if (hora < 7) {
        const [ano, mes, dia] = data.split('-').map(Number);
        const ontem = new Date(ano, mes - 1, dia - 1);
        return [data, format(ontem, 'yyyy-MM-dd')];
    }
    return [data];
}

function ultimoRegistro(folha) {
    if (!folha?.registros) return null;
    const regs = [...folha.registros].reverse();
    return regs.find(r => r.temp_minima > 0 || r.temp_maxima > 0 || r.esp_freq > 0 || r.umidade_real > 0 || r.material) || regs[0] || null;
}

export default function PainelSecadorQualidade() {
    const [folhas, setFolhas] = useState([]);
    const [loading, setLoading] = useState(true);

    const carregar = async () => {
        try {
            const datas = getDatasAtivas();
            let todas = [];
            for (const d of datas) {
                try {
                    const f = await base44.entities.FolhaQualidadeSecador.filter({ data: d });
                    todas = [...todas, ...(f || [])];
                } catch {}
            }
            setFolhas(todas);
        } catch (e) {
            console.error('Erro ao carregar qualidade secador:', e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        carregar();
        const interval = setInterval(carregar, 30000);
        return () => clearInterval(interval);
    }, []);

    const resumo = SECADORES.map(nome => {
        const folha = folhas.find(f => f.secador === nome && f.status === 'em_andamento');
        const reg = ultimoRegistro(folha);
        const materiais = new Set();
        if (folha?.materiais_clientes) {
            folha.materiais_clientes.forEach(mc => {
                if (mc.material && mc.material !== 'N/D') materiais.add(mc.material);
            });
        }
        (folha?.registros || []).forEach(r => {
            if (r.material && r.material !== 'N/D') materiais.add(r.material);
        });
        return {
            nome,
            ativo: !!folha,
            turno: folha?.turno || '—',
            material: materiais.size > 0 ? Array.from(materiais).join(' • ') : (reg?.material && reg.material !== 'N/D' ? reg.material : ''),
            tempMin: reg?.temp_minima || 0,
            tempMax: reg?.temp_maxima || 0,
            umidade: reg?.umidade_real || reg?.umidade_predominante || 0,
            espessura: reg?.esp_freq || 0,
            vel: reg?.vel_final || reg?.vel_calculada || 0,
            pacotes: (folha?.registros || []).reduce((s, r) => s + (r.contagem_pacotes || 0), 0),
            inspector: folha?.nome_inspector || '',
        };
    });

    if (loading) {
        return (
            <div className="flex items-center justify-center py-6">
                <Loader2 className="w-5 h-5 animate-spin text-cyan-400" />
                <span className="ml-2 text-sm text-white/60">Carregando qualidade dos secadores...</span>
            </div>
        );
    }

    return (
        <div className="w-full">
            <div className="flex items-center gap-2 mb-3">
                <div className="w-1 h-4 bg-pink-400 rounded-full" />
                <span className="text-pink-400 text-xs font-semibold tracking-widest uppercase">Qualidade — Secador</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {resumo.map(s => {
                    const c = CORES[s.nome];
                    return (
                        <div
                            key={s.nome}
                            className={`relative overflow-hidden rounded-2xl p-4 bg-gradient-to-br ${c.bg} border ${s.ativo ? c.border : 'border-white/10'} transition-all`}
                            style={{ boxShadow: s.ativo ? `0 0 24px ${c.glow}` : 'none' }}
                        >
                            {/* Indicador de status */}
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                    <div className="p-1.5 rounded-lg" style={{ background: c.prim + '22' }}>
                                        <Wind className="w-4 h-4" style={{ color: c.prim }} />
                                    </div>
                                    <span className="text-sm font-bold text-white">{s.nome}</span>
                                </div>
                                {s.ativo ? (
                                    <span className="flex items-center gap-1 text-[10px] font-bold text-green-400">
                                        <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                                        ATIVO
                                    </span>
                                ) : (
                                    <span className="text-[10px] font-bold text-white/30">PARADO</span>
                                )}
                            </div>

                            {/* Material passando */}
                            <div className="mb-3 min-h-[44px]">
                                {s.material ? (
                                    <div className="rounded-lg px-2.5 py-1.5 bg-white/10 backdrop-blur-sm">
                                        <p className="text-[9px] text-white/50 uppercase tracking-wider font-semibold mb-0.5">Material passando</p>
                                        <p className="text-[13px] text-white font-bold leading-tight">{s.material}</p>
                                    </div>
                                ) : (
                                    <div className="rounded-lg px-2.5 py-1.5 bg-white/5 border border-white/5">
                                        <p className="text-[11px] text-white/30 italic">Sem material registrado</p>
                                    </div>
                                )}
                            </div>

                            {/* Métricas */}
                            {s.ativo && s.tempMax > 0 ? (
                                <div className="grid grid-cols-2 gap-1.5">
                                    <div className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 bg-white/5">
                                        <Thermometer className="w-3 h-3 text-orange-300" />
                                        <div>
                                            <p className="text-[8px] text-white/40 uppercase leading-none">Temp</p>
                                            <p className="text-[11px] text-white font-bold leading-tight">{s.tempMin}–{s.tempMax}°C</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 bg-white/5">
                                        <Droplets className="w-3 h-3 text-blue-300" />
                                        <div>
                                            <p className="text-[8px] text-white/40 uppercase leading-none">Umid.</p>
                                            <p className="text-[11px] text-white font-bold leading-tight">{s.umidade > 0 ? s.umidade + '%' : '—'}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 bg-white/5">
                                        <Gauge className="w-3 h-3 text-green-300" />
                                        <div>
                                            <p className="text-[8px] text-white/40 uppercase leading-none">Veloc.</p>
                                            <p className="text-[11px] text-white font-bold leading-tight">{s.vel > 0 ? s.vel.toFixed(0) : '—'}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 bg-white/5">
                                        <Package className="w-3 h-3 text-purple-300" />
                                        <div>
                                            <p className="text-[8px] text-white/40 uppercase leading-none">Pacotes</p>
                                            <p className="text-[11px] text-white font-bold leading-tight">{s.pacotes}</p>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex items-center gap-1.5 text-white/30">
                                    <User className="w-3 h-3" />
                                    <span className="text-[10px]">Aguardando produção</span>
                                </div>
                            )}

                            {/* Rodapé turno */}
                            {s.ativo && (
                                <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between">
                                    <span className="text-[9px] text-white/40 uppercase tracking-wider">Turno {s.turno}</span>
                                    {s.inspector && <span className="text-[9px] text-white/50 truncate max-w-[100px]">{s.inspector}</span>}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}