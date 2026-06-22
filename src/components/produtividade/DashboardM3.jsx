import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { format, subDays, startOfWeek, endOfWeek, addWeeks, subWeeks, startOfMonth, endOfMonth, getDaysInMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { motion } from 'framer-motion';
import { TrendingUp, BarChart2, Sun, Moon, Layers, ChevronLeft, ChevronRight, Calendar } from 'lucide-react';

const EQUIPES_DIA = Array.from({ length: 14 }, (_, i) => String(i + 1).padStart(2, '0')).filter(eq => eq !== '13');
const EQUIPES_NOITE = Array.from({ length: 14 }, (_, i) => String(i + 15).padStart(2, '00')).filter(eq => !['23', '24'].includes(eq));

/**
 * Retorna a "data de produção" de uma folha com base no horário de criação (horário de Brasília).
 * - 07:00–16:59 → dia atual da criação (turno dia)
 * - 17:00–03:59 → dia em que o turno noite começou (ou seja, o mesmo dia das 17h)
 *   ex: criada às 23h do dia 08 → data de produção = 08
 *       criada às 02h do dia 09 → data de produção = 08 (noite do 08)
 * - 04:00–06:59 → período de transição, conta como dia anterior (noite anterior)
 */
function getDataProducao(folha) {
    if (!folha.created_date) return folha.data;
    // Converter para horário de Brasília (UTC-3)
    const dt = new Date(folha.created_date);
    const brasiliaOffset = -3 * 60; // minutos
    const utcMinutes = dt.getTime() / 60000 + dt.getTimezoneOffset();
    const brasiliaDate = new Date((utcMinutes + brasiliaOffset) * 60000);

    const hora = brasiliaDate.getHours();
    const ano = brasiliaDate.getFullYear();
    const mes = String(brasiliaDate.getMonth() + 1).padStart(2, '0');
    const dia = String(brasiliaDate.getDate()).padStart(2, '0');
    const dataHoje = `${ano}-${mes}-${dia}`;

    if (hora >= 7 && hora < 17) {
        // Turno dia: 07:00–16:59 → data do próprio dia
        return dataHoje;
    } else if (hora >= 17) {
        // Turno noite iniciando: 17:00–23:59 → data do próprio dia
        return dataHoje;
    } else {
        // 00:00–06:59 → é continuação da noite anterior, volta 1 dia
        const ontem = new Date(brasiliaDate);
        ontem.setDate(ontem.getDate() - 1);
        const aAno = ontem.getFullYear();
        const aMes = String(ontem.getMonth() + 1).padStart(2, '0');
        const aDia = String(ontem.getDate()).padStart(2, '0');
        return `${aAno}-${aMes}-${aDia}`;
    }
}

function calcularM3Folha(folha) {
    if (folha.totalM3Mesclado?.total) return folha.totalM3Mesclado.total;
    if (!folha.producao || !folha.equipes) return 0;
    const equipesArray = folha.turno === 'noite' ? EQUIPES_NOITE : EQUIPES_DIA;
    let total = 0;
    equipesArray.forEach(eqNum => {
        const config = folha.equipes?.find(e => e.numero === eqNum) || {};
        let matAtual = config;
        let pecas = 0;
        (folha.producao || []).forEach(row => {
            const qtd = row[`equipe${eqNum}`] || 0;
            if (row.mudancasEquipes?.[eqNum]) {
                if (pecas > 0 && matAtual?.espessura_mm && matAtual?.largura_mm && matAtual?.comprimento_mm) {
                    total += pecas * (matAtual.espessura_mm / 1000) * (matAtual.largura_mm / 1000) * (matAtual.comprimento_mm / 1000);
                }
                const m = row.mudancasEquipes[eqNum];
                matAtual = { espessura_mm: m.espessura, largura_mm: parseInt(m.dimensao?.split('x')[1]) || 0, comprimento_mm: parseInt(m.dimensao?.split('x')[2]) || 0 };
                pecas = qtd;
            } else {
                pecas += qtd;
            }
        });
        if (pecas > 0 && matAtual?.espessura_mm && matAtual?.largura_mm && matAtual?.comprimento_mm) {
            total += pecas * (matAtual.espessura_mm / 1000) * (matAtual.largura_mm / 1000) * (matAtual.comprimento_mm / 1000);
        }
    });
    return total;
}

export default function DashboardM3() {
    // Data de produção "hoje" em horário de Brasília
    const agoraBrasilia = (() => {
        const dt = new Date();
        const brasiliaOffset = -3 * 60;
        const utcMinutes = dt.getTime() / 60000 + dt.getTimezoneOffset();
        return new Date((utcMinutes + brasiliaOffset) * 60000);
    })();
    const horaAtual = agoraBrasilia.getHours();
    // Se for entre 00:00–06:59, o "hoje de produção" é ontem
    const dataProducaoHoje = (() => {
        const base = horaAtual < 7 ? new Date(agoraBrasilia.getTime() - 86400000) : agoraBrasilia;
        const a = base.getFullYear();
        const m = String(base.getMonth() + 1).padStart(2, '0');
        const d = String(base.getDate()).padStart(2, '0');
        return `${a}-${m}-${d}`;
    })();
    const hoje = dataProducaoHoje;
    const [semanaOffset, setSemanaOffset] = useState(0); // 0 = semana atual, -1 = semana passada, etc.
    const [modoVisualizacao, setModoVisualizacao] = useState('semana'); // 'semana' | 'mes'
    const [mesOffset, setMesOffset] = useState(0); // 0 = mês atual, -1 = mês passado, etc.

    // Referência da semana visualizada
    const semanaRef = addWeeks(new Date(), semanaOffset);
    const inicioSemanaVis = format(startOfWeek(semanaRef, { weekStartsOn: 1 }), 'yyyy-MM-dd');
    const fimSemanaVis = format(endOfWeek(semanaRef, { weekStartsOn: 1 }), 'yyyy-MM-dd');
    const isSemanaAtual = semanaOffset === 0;

    // Label da semana navegada
    const labelSemana = isSemanaAtual
        ? 'Esta Semana'
        : `Sem. ${format(new Date(inicioSemanaVis + 'T12:00:00'), 'dd/MM')} – ${format(new Date(fimSemanaVis + 'T12:00:00'), 'dd/MM')}`;

    // Mês navegado
    const mesRef = new Date(new Date().getFullYear(), new Date().getMonth() + mesOffset, 1);
    const inicioMes = format(startOfMonth(mesRef), 'yyyy-MM-dd');
    const fimMes = format(endOfMonth(mesRef), 'yyyy-MM-dd');
    const nomeMes = format(mesRef, "MMM/yyyy", { locale: ptBR });
    const isMesAtual = mesOffset === 0;

    // --- Queries ---
    const { data: folhasHojeRaw = [] } = useQuery({
        queryKey: ['dash-hoje', hoje],
        queryFn: async () => {
            // Busca folhas do dia atual E do dia seguinte (para pegar as noturnas que cruzam meia-noite)
            // Chamadas sequenciais para evitar rate limit
            const diaAtual = await base44.entities.FolhaProdutividade.filter({ data: hoje }, 'numero_folha');
            let diaSeguinte = [];
            try {
                const amanha = format(new Date(new Date(hoje + 'T12:00:00').getTime() + 86400000), 'yyyy-MM-dd');
                diaSeguinte = await base44.entities.FolhaProdutividade.filter({ data: amanha }, 'numero_folha');
            } catch {}
            return [...diaAtual, ...diaSeguinte];
        },
        staleTime: 15000,
        refetchInterval: 30000,
    });
    // Filtrar pelo horário real de criação
    const folhasHoje = folhasHojeRaw.filter(f => getDataProducao(f) === hoje);

    // Buscar folhas para a semana navegada (pega mais para cobrir qualquer semana)
    const { data: folhasPool = [] } = useQuery({
        queryKey: ['dash-pool'],
        queryFn: () => base44.entities.FolhaProdutividade.filter({ status: 'finalizada' }, '-data', 100),
        staleTime: 60000,
        refetchInterval: 120000,
    });

    // Conjunto completo de folhas (pool finalizadas + folhasHoje), deduplicado por ID
    // e também por (data_producao, turno): prefere folhas com totalM3Mesclado (mescladas),
    // pois elas representam a soma consolidada das folhas originais do mesmo turno.
    const todasFolhas = (() => {
        const map = new Map();
        folhasPool.forEach(f => map.set(f.id, f));
        folhasHoje.forEach(f => { if (!map.has(f.id)) map.set(f.id, f); });
        // Segunda passada: agrupa por (data_producao, turno) e resolve duplicatas
        const grupos = new Map();
        Array.from(map.values()).forEach(f => {
            const chave = `${getDataProducao(f)}|${f.turno}`;
            if (!grupos.has(chave)) {
                grupos.set(chave, []);
            }
            grupos.get(chave).push(f);
        });
        const final = [];
        grupos.forEach((folhasDoGrupo) => {
            const mescladas = folhasDoGrupo.filter(f => f.totalM3Mesclado?.total);
            if (mescladas.length > 0) {
                // Quando há folha(s) mesclada(s), usa apenas a mais recente delas
                // e ignora as folhas brutas (que já estão representadas na mesclada)
                final.push(mescladas.reduce((a, b) =>
                    new Date(a.created_date) > new Date(b.created_date) ? a : b
                ));
            } else {
                // Sem mesclada: mantém todas as folhas brutas do grupo
                folhasDoGrupo.forEach(f => final.push(f));
            }
        });
        return final;
    })();

    // Folhas da semana visualizada (usando data de produção real)
    const folhasSemanaVis = todasFolhas.filter(f => {
        const dp = getDataProducao(f);
        return dp >= inicioSemanaVis && dp <= fimSemanaVis;
    });

    // Folhas do mês atual
    const folhasMes = todasFolhas.filter(f => {
        const dp = getDataProducao(f);
        return dp >= inicioMes && dp <= fimMes;
    });

    // --- Cálculos ---
    const folhasHojeDedup = todasFolhas.filter(f => getDataProducao(f) === hoje);
    const m3Dia = folhasHojeDedup.reduce((acc, f) => acc + calcularM3Folha(f), 0);
    const m3DiaTurno = {
        dia: folhasHojeDedup.filter(f => f.turno === 'dia').reduce((acc, f) => acc + calcularM3Folha(f), 0),
        noite: folhasHojeDedup.filter(f => f.turno === 'noite').reduce((acc, f) => acc + calcularM3Folha(f), 0),
    };

    const m3Semana = folhasSemanaVis.reduce((acc, f) => acc + calcularM3Folha(f), 0);

    const m3Mes = folhasMes.reduce((acc, f) => acc + calcularM3Folha(f), 0);
    // Dias úteis do mês com produção
    const diasComProducaoMes = new Set(folhasMes.map(f => getDataProducao(f))).size;
    const mediaDiaMes = diasComProducaoMes > 0 ? m3Mes / diasComProducaoMes : 0;

    const calcularPecas = (folhas) => folhas.reduce((acc, f) => {
        if (!f.producao) return acc;
        const equipesArray = f.turno === 'noite' ? EQUIPES_NOITE : EQUIPES_DIA;
        equipesArray.forEach(eq => {
            f.producao.forEach(row => {
                const v = row[`equipe${eq}`];
                if (v && !isNaN(v)) acc += v;
            });
        });
        return acc;
    }, 0);

    const pecasHoje = calcularPecas(folhasHojeDedup);
    const pecasSemana = calcularPecas(folhasSemanaVis);
    const pecasMes = calcularPecas(folhasMes);

    // Extrai materiais únicos produzidos em um conjunto de folhas
    const extrairMateriais = (folhas) => {
        const mats = new Map();
        folhas.forEach(f => {
            const equipesArray = f.turno === 'noite' ? EQUIPES_NOITE : EQUIPES_DIA;
            equipesArray.forEach(eqNum => {
                const config = f.equipes?.find(e => e.numero === eqNum);
                if (!config?.espessura_mm || !config?.largura_mm || !config?.comprimento_mm) return;
                const key = `${config.espessura_mm}x${config.largura_mm}x${config.comprimento_mm}`;
                if (!mats.has(key)) {
                    mats.set(key, { esp: config.espessura_mm, larg: config.largura_mm, comp: config.comprimento_mm });
                }
                // Mudanças de material
                (f.producao || []).forEach(row => {
                    if (row.mudancasEquipes?.[eqNum]) {
                        const m = row.mudancasEquipes[eqNum];
                        const dims = m.dimensao?.split('x') || [];
                        const larg = parseInt(dims[1]) || 0;
                        const comp = parseInt(dims[2]) || 0;
                        if (m.espessura && larg && comp) {
                            const k = `${m.espessura}x${larg}x${comp}`;
                            if (!mats.has(k)) mats.set(k, { esp: m.espessura, larg, comp });
                        }
                    }
                });
            });
        });
        return Array.from(mats.values());
    };

    const materiaisSemana = extrairMateriais(folhasSemanaVis);
    const materiaisMes = extrairMateriais(folhasMes);
    const materiaisHoje = extrairMateriais(folhasHojeDedup);

    // --- Gráfico de barras: últimos 7 dias ---
    const todosOsDias = {};
    for (let i = 6; i >= 0; i--) {
        const d = format(subDays(agoraBrasilia, i), 'yyyy-MM-dd');
        todosOsDias[d] = 0;
    }
    // Usa todasFolhas (pool + folhasHoje já deduplicados) para evitar dupla contagem
    todasFolhas.forEach(f => {
        const dp = getDataProducao(f);
        if (todosOsDias.hasOwnProperty(dp)) {
            todosOsDias[dp] += calcularM3Folha(f);
        }
    });

    const diasMap = Object.fromEntries(
        Object.entries(todosOsDias).filter(([data, val]) => {
            const diaSemana = new Date(data + 'T12:00:00').getDay();
            const fimDeSemana = diaSemana === 0 || diaSemana === 6;
            return !fimDeSemana || val > 0;
        })
    );

    const maxVal = Math.max(...Object.values(diasMap), 0.1);

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="w-full max-w-2xl mx-auto px-4 mt-6"
        >
            {/* Label seção */}
            <div className="flex items-center gap-2 mb-3">
                <div className="w-1 h-4 bg-cyan-400 rounded-full" />
                <span className="text-cyan-400 text-xs font-semibold tracking-widest uppercase">Produção — Colagem</span>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-3">
                {/* Card Hoje: M³ + Peças lado a lado */}
                <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-3 text-white">
                    <div className="flex items-center gap-2 mb-2">
                        <BarChart2 className="w-4 h-4 text-blue-300" />
                        <span className="text-xs text-white/60 font-medium uppercase tracking-wider">Hoje</span>
                    </div>
                    <div className="flex gap-2">
                        {/* M³ */}
                        <div className="flex-1 bg-white/10 rounded-xl p-2">
                            <p className="text-2xl font-black text-blue-300">{m3Dia.toFixed(2)}</p>
                            <p className="text-[10px] text-white/50">m³</p>
                            <div className="flex gap-2 mt-1.5">
                                <div className="flex items-center gap-1">
                                    <Sun className="w-3 h-3 text-yellow-300" />
                                    <span className="text-[10px] text-white/60">{m3DiaTurno.dia.toFixed(1)}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <Moon className="w-3 h-3 text-indigo-300" />
                                    <span className="text-[10px] text-white/60">{m3DiaTurno.noite.toFixed(1)}</span>
                                </div>
                            </div>
                        </div>
                        {/* Peças */}
                        <div className="flex-1 bg-white/10 rounded-xl p-2">
                            <p className="text-2xl font-black text-cyan-300">{pecasHoje.toLocaleString('pt-BR')}</p>
                            <p className="text-[10px] text-white/50">peças</p>
                            {materiaisHoje.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-2">
                                    {materiaisHoje.map(m => (
                                        <span key={`${m.esp}x${m.larg}x${m.comp}`} className="text-[11px] bg-white/15 text-white/90 rounded-md px-2 py-1 font-semibold">
                                            {m.esp}mm {m.larg}×{m.comp}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Card Semana / Mês com toggle e navegação */}
                <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 text-white">
                    {/* Toggle semana/mês */}
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-1 bg-white/10 rounded-lg p-0.5">
                            <button
                                onClick={() => setModoVisualizacao('semana')}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-all ${modoVisualizacao === 'semana' ? 'bg-white/20 text-white' : 'text-white/40'}`}
                            >
                                SEM
                            </button>
                            <button
                                onClick={() => setModoVisualizacao('mes')}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-all ${modoVisualizacao === 'mes' ? 'bg-white/20 text-white' : 'text-white/40'}`}
                            >
                                MÊS
                            </button>
                        </div>
                        <TrendingUp className="w-4 h-4 text-green-300" />
                    </div>

                    {modoVisualizacao === 'semana' ? (
                        <>
                            {/* Navegação de semana */}
                            <div className="flex items-center justify-between mb-1">
                                <button
                                    onClick={() => setSemanaOffset(o => o - 1)}
                                    className="p-0.5 rounded hover:bg-white/20 text-white/50 hover:text-white transition-colors"
                                >
                                    <ChevronLeft className="w-3.5 h-3.5" />
                                </button>
                                <span className="text-[10px] text-white/50 font-medium uppercase tracking-wider">{labelSemana}</span>
                                <button
                                    onClick={() => setSemanaOffset(o => Math.min(o + 1, 0))}
                                    disabled={isSemanaAtual}
                                    className={`p-0.5 rounded transition-colors ${isSemanaAtual ? 'text-white/20 cursor-default' : 'hover:bg-white/20 text-white/50 hover:text-white'}`}
                                >
                                    <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                            </div>
                            <p className="text-3xl font-black text-green-300">{m3Semana.toFixed(2)}</p>
                            <p className="text-xs text-white/50 mt-1">m³ acumulados</p>
                            <div className="mt-3 pt-3 border-t border-white/10 space-y-1.5">
                                <div className="flex items-center gap-1.5">
                                    <Layers className="w-3 h-3 text-white/40" />
                                    <span className="text-xs text-white/70">{pecasSemana.toLocaleString('pt-BR')} peças</span>
                                </div>
                                {materiaisSemana.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mt-1">
                                        {materiaisSemana.map(m => (
                                            <span key={`${m.esp}x${m.larg}x${m.comp}`} className="text-[11px] bg-white/15 text-white/90 rounded-md px-2 py-1 font-semibold">
                                                {m.esp}mm {m.larg}×{m.comp}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="flex items-center justify-between mb-1">
                                <button
                                    onClick={() => setMesOffset(o => o - 1)}
                                    className="p-0.5 rounded hover:bg-white/20 text-white/50 hover:text-white transition-colors"
                                >
                                    <ChevronLeft className="w-3.5 h-3.5" />
                                </button>
                                <span className="text-[10px] text-white/50 font-medium uppercase tracking-wider flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    {nomeMes}
                                </span>
                                <button
                                    onClick={() => setMesOffset(o => Math.min(o + 1, 0))}
                                    disabled={isMesAtual}
                                    className={`p-0.5 rounded transition-colors ${isMesAtual ? 'text-white/20 cursor-default' : 'hover:bg-white/20 text-white/50 hover:text-white'}`}
                                >
                                    <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                            </div>
                            <p className="text-3xl font-black text-green-300">{m3Mes.toFixed(2)}</p>
                            <p className="text-xs text-white/50 mt-1">m³ no mês</p>
                            <div className="mt-3 pt-3 border-t border-white/10 space-y-1.5">
                                <div className="flex items-center gap-1.5">
                                    <Layers className="w-3 h-3 text-white/40" />
                                    <span className="text-xs text-white/70">{pecasMes.toLocaleString('pt-BR')} peças</span>
                                </div>
                                {materiaisMes.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mt-1">
                                        {materiaisMes.map(m => (
                                            <span key={`${m.esp}x${m.larg}x${m.comp}`} className="text-[11px] bg-white/15 text-white/90 rounded-md px-2 py-1 font-semibold">
                                                {m.esp}mm {m.larg}×{m.comp}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Mini gráfico de barras */}
            <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 text-white">
                <p className="text-sm text-white/60 font-semibold uppercase tracking-wider mb-4">Últimos dias (m³)</p>
                <div className="flex items-end gap-2 h-36">
                    {Object.entries(diasMap).map(([data, val]) => {
                        const isHoje = data === hoje;
                        const altura = maxVal > 0 ? Math.max((val / maxVal) * 100, val > 0 ? 8 : 3) : 3;
                        const label = format(new Date(data + 'T12:00:00'), 'dd/MM', { locale: ptBR });
                        const diaSemana = new Date(data + 'T12:00:00').getDay();
                        const nomeDia = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SAB'][diaSemana];
                        return (
                            <div key={data} className="flex-1 flex flex-col items-center gap-1.5">
                                <span className="text-sm text-white/80 font-bold">{val > 0 ? val.toFixed(1) : ''}</span>
                                <div className="flex-1 w-full flex items-end">
                                    <div
                                        className={`w-full rounded-t transition-all duration-700 ${isHoje ? 'bg-blue-400' : 'bg-white/30'}`}
                                        style={{ height: val > 0 ? `${altura}%` : '3px' }}
                                    />
                                </div>
                                <span className={`text-xs font-semibold ${isHoje ? 'text-blue-300 font-bold' : 'text-white/60'}`}>{label}</span>
                                <span className={`text-xs font-bold ${isHoje ? 'text-blue-400' : 'text-blue-300/70'}`}>{nomeDia}</span>
                            </div>
                        );
                    })}
                </div>
            </div>
        </motion.div>
    );
}