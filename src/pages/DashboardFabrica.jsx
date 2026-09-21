import React, { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { ArrowLeft, BarChart3, Maximize2, Minimize2, Target, Loader2, Users, Package, Boxes, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createPageUrl } from '@/utils';
import VerificarAcesso from '@/components/VerificarAcesso';
import CarrosselEquipes from '@/components/dashboard-fabrica/CarrosselEquipes';
import DialogMetas from '@/components/dashboard-fabrica/DialogMetas';
import StatusAtualizacao from '@/components/dashboard-fabrica/StatusAtualizacao';
import AjustarTelaTV from '@/components/dashboard-fabrica/AjustarTelaTV';
import { calcularMetricasFolha, META_CAMADAS_DIA, EQUIPES_DIA, EQUIPES_NOITE, HORAS_DIA, HORAS_NOITE, getHorasDia } from '@/lib/calculosProducao';
import { META_CAMADAS_HORA } from '@/components/dashboard-fabrica/IndicadorMetaHora';

const TODAS_EQUIPES = [...EQUIPES_DIA, ...EQUIPES_NOITE].sort();
const fmt = (n, dec = 0) => (n || 0).toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });

export default function DashboardFabrica() {
    const queryClient = useQueryClient();
    const [agora, setAgora] = useState(new Date());
    const [fullscreen, setFullscreen] = useState(false);
    const [metasOpen, setMetasOpen] = useState(false);

    useEffect(() => {
        const t = setInterval(() => setAgora(new Date()), 1000);
        return () => clearInterval(t);
    }, []);

    useEffect(() => {
        const h = () => setFullscreen(!!document.fullscreenElement);
        document.addEventListener('fullscreenchange', h);
        return () => document.removeEventListener('fullscreenchange', h);
    }, []);

    const hoje = format(agora, 'yyyy-MM-dd');
    const ontem = format(new Date(agora.getTime() - 86400000), 'yyyy-MM-dd');
    const horaAtual = agora.getHours();
    // Após meia-noite e antes do turno do dia (07h), folhas da noite pertencem ao dia anterior
    const aposMeiaNoite = horaAtual >= 0 && horaAtual < 7;
    const datasParaQuery = aposMeiaNoite ? [ontem, hoje] : [hoje];

    const { data: folhasBrutas = [], isLoading, isFetching } = useQuery({
        queryKey: ['folhas-hoje', datasParaQuery.join(',')],
        queryFn: () => base44.entities.FolhaProdutividade.filter({ data: { $in: datasParaQuery }, status: 'em_andamento' }, 'numero_folha'),
        refetchInterval: 15000,
    });

    // Folhas originais que já foram englobadas por uma folha mesclada não podem
    // ser somadas em dobro — a mesclada já traz a soma das produções delas
    const folhas = useMemo(() => {
        const cobertas = new Set();
        folhasBrutas.forEach(f => (f.folhas_originais || []).forEach(id => cobertas.add(id)));
        return folhasBrutas.filter(f => !cobertas.has(f.id));
    }, [folhasBrutas]);

    const { data: metas = [] } = useQuery({
        queryKey: ['metas-producao'],
        queryFn: () => base44.entities.MetaProducaoEquipe.list(),
        refetchInterval: 30000,
    });

    useEffect(() => {
        const unsubscribe = base44.entities.FolhaProdutividade.subscribe(() => {
            queryClient.invalidateQueries({ queryKey: ['folhas-hoje'] });
        });
        return unsubscribe;
    }, [queryClient]);

    const metasMap = useMemo(() => {
        const m = {};
        metas.forEach(r => { m[r.equipe] = r.meta_pecas || 0; });
        return m;
    }, [metas]);

    // Soma a produção de todas as folhas abertas do dia, por equipe
    const agregado = useMemo(() => {
        const acc = {};
        folhas.forEach(f => {
            const turnoFolha = f.turno || 'dia';
            const metricas = calcularMetricasFolha(f);
            // Fim do turno do dia conforme o dia da semana (sex 16:00, sáb 12:00)
            const horasTurnoFolha = turnoFolha === 'noite' ? HORAS_NOITE : getHorasDia(f.data);
            // Camadas configuradas por equipe nesta folha (3/5/7/9/11/13)
            const camadasPorEquipe = {};
            (f.equipes || []).forEach(c => {
                const n = Number(c.camadas);
                if (c.numero && n > 0) camadasPorEquipe[c.numero] = n;
            });
            Object.entries(metricas).forEach(([eq, d]) => {
                if (!acc[eq]) acc[eq] = { pecas: 0, m3: 0, capa: 0, rt: 0, camadasProduzidas: 0, camadas: 0, materiais: {}, horas: {}, mudancas: [], turno: turnoFolha, horasTurno: horasTurnoFolha };
                const a = acc[eq];
                a.pecas += d.pecas;
                a.m3 += d.m3;
                a.capa += d.capa;
                a.rt += d.rt;
                // Conversão: peças produzidas × camadas configuradas
                const camadasEq = camadasPorEquipe[eq] || 0;
                a.camadasProduzidas += d.pecas * camadasEq;
                if (camadasEq) a.camadas = camadasEq;
                (d.materiais || []).forEach(mat => {
                    if (!a.materiais[mat.dimensao]) a.materiais[mat.dimensao] = { dimensao: mat.dimensao, pecas: 0, m3: 0, contrato: '', qualidade: '' };
                    a.materiais[mat.dimensao].pecas += mat.pecas;
                    a.materiais[mat.dimensao].m3 += mat.m3;
                    if (mat.contrato) a.materiais[mat.dimensao].contrato = mat.contrato;
                    if (mat.qualidade) a.materiais[mat.dimensao].qualidade = mat.qualidade;
                });
            });
            // Troca de material ENTRE folhas: a dimensão configurada da equipe
            // mudou de uma folha para a seguinte — a hora da troca é o primeiro
            // lançamento da equipe na nova folha
            const primeiraHoraEquipe = {};
            (f.producao || []).forEach(row => {
                if (!row.hora) return;
                Object.keys(metricas).forEach(eq => {
                    const v = row[`equipe${eq}`];
                    if (v !== null && v !== undefined && v !== '' && !isNaN(Number(v)) && !primeiraHoraEquipe[eq]) {
                        primeiraHoraEquipe[eq] = row.hora;
                    }
                });
            });
            Object.keys(metricas).forEach(eq => {
                const config = (f.equipes || []).find(c => c.numero === eq);
                const dim = config?.dimensao || '';
                if (!dim) return;
                const a = acc[eq];
                if (a.dimensaoAnterior && a.dimensaoAnterior !== dim && primeiraHoraEquipe[eq]) {
                    a.mudancas.push({
                        hora: primeiraHoraEquipe[eq],
                        dimensao: dim,
                        qualidade: config.qualidade || '',
                        contrato: config.contrato || ''
                    });
                }
                a.dimensaoAnterior = dim;
            });

            // Produção hora a hora (para o gráfico de constância)
            (f.producao || []).forEach(row => {
                if (!row.hora) return;
                Object.keys(metricas).forEach(eq => {
                    const v = row[`equipe${eq}`];
                    const isNum = v !== null && v !== undefined && v !== '' && !isNaN(Number(v));
                    const a = acc[eq];
                    if (!a.horas[row.hora]) a.horas[row.hora] = { valor: 0, lancado: false };
                    a.horas[row.hora].valor += Number(v) || 0;
                    if (isNum) a.horas[row.hora].lancado = true;
                    // Camadas feitas nesta hora: peças × camadas do material da folha
                    a.horas[row.hora].camadas = (a.horas[row.hora].camadas || 0) + (Number(v) || 0) * (camadasPorEquipe[eq] || 0);
                    // Mudança de material registrada nesta hora para a equipe
                    const mud = row.mudancasEquipes?.[eq];
                    if (mud && mud.dimensao) {
                        a.horas[row.hora].mudanca = mud;
                        a.mudancas.push({ hora: row.hora, ...mud });
                    }
                });
            });
        });
        Object.values(acc).forEach(a => {
            a.materiais = Object.values(a.materiais).sort((x, y) => y.pecas - x.pecas);
            const horasTurno = a.horasTurno || (a.turno === 'noite' ? HORAS_NOITE : HORAS_DIA);
            // Apenas as horas com lançamento real entram na média e no gráfico
            a.serie = horasTurno
                .filter(h => a.horas[h]?.lancado)
                .map(h => ({ hora: h, valor: a.horas[h].valor, mudanca: a.horas[h].mudanca || null }));
            a.lancadas = a.serie.length;
            // Valores por hora em CAMADAS: feito = peças × camadas do material;
            // meta = meta de peças/h (1.112 ÷ camadas) × camadas. Saldo da hora
            // (verde/vermelho) e saldo acumulado que carrega para a próxima hora
            let saldoAcum = 0;
            a.serieHora = a.serie.map(s => {
                const pecas = a.horas[s.hora]?.valor || 0;
                const camadasHora = a.horas[s.hora]?.camadas || 0;
                const camadasMat = pecas > 0 && camadasHora > 0 ? camadasHora / pecas : (a.camadas || 0);
                const metaPecasHora = camadasMat > 0 ? META_CAMADAS_HORA / camadasMat : 0;
                const metaHora = Math.round(metaPecasHora * camadasMat);
                const feito = pecas * camadasMat;
                const saldoHora = metaHora > 0 ? feito - metaHora : 0;
                saldoAcum += saldoHora;
                return { hora: s.hora, feito, metaHora, saldoHora, pecas, metaPecasHora: Math.round(metaPecasHora) };
            });
            a.saldoHoraTotal = saldoAcum;
            a.restantes = Math.max(horasTurno.length - a.lancadas, 0);
            a.media = a.lancadas > 0 ? a.pecas / a.lancadas : 0;
            a.previsao = a.restantes > 0 ? a.pecas + a.media * a.restantes : a.pecas;
            a.mediaM3 = a.lancadas > 0 ? a.m3 / a.lancadas : 0;
            a.previsaoM3 = a.restantes > 0 ? a.m3 + a.mediaM3 * a.restantes : a.m3;
            // Previsão de camadas: camadas JÁ produzidas (cada hora com o material
            // vigente, ex: horas no 5C contam ×5) + horas restantes projetadas no
            // material atual (ex: 3C)
            a.previsaoCamadas = a.camadasProduzidas + (a.restantes > 0 ? a.media * a.restantes * (a.camadas || 0) : 0);
        });
        return acc;
    }, [folhas]);

    // Ranking: quem tem meta é ordenado pelo % da meta; sem meta, fica abaixo (por peças)
    const ranking = useMemo(() => {
        const lista = Object.entries(agregado)
            .filter(([, d]) => d.pecas > 0 || d.m3 > 0)
            .map(([eq, d]) => {
                const meta = metasMap[eq] || 0;
                return { eq, ...d, meta, pct: meta > 0 ? (d.pecas / meta) * 100 : null };
            });
        const chave = t => t.meta > 0 ? 1000000 + t.pct : t.pecas;
        lista.sort((a, b) => chave(b) - chave(a));
        return lista.map((t, i) => ({ ...t, posicao: i + 1 }));
    }, [agregado, metasMap]);

    // Equipes com lançamentos, em ordem numérica crescente — o carrossel percorre
    // somente as preenchidas, pulando automaticamente as que não têm lançamentos
    const equipesAtivas = [...ranking].sort((a, b) => parseInt(a.eq) - parseInt(b.eq));
    const totalPecas = ranking.reduce((acc, t) => acc + t.pecas, 0);
    const totalM3 = ranking.reduce((acc, t) => acc + t.m3, 0);
    const totalCamadas = ranking.reduce((acc, t) => acc + (t.camadasProduzidas || 0), 0);
    // Meta de camadas é POR EQUIPE (10.000 cada), não um único total do dia
    const metaCamadasTotal = META_CAMADAS_DIA * (ranking.length || 1);
    const pctCamadasDia = (totalCamadas / metaCamadasTotal) * 100;
    const comMeta = ranking.filter(t => t.meta > 0);
    const metaMedia = comMeta.length > 0 ? comMeta.reduce((acc, t) => acc + t.pct, 0) / comMeta.length : null;
    const turnoLabel = ranking.length > 0
        ? (parseInt(ranking[0].eq) >= 15 ? 'Turno Noite 🌙' : 'Turno Dia ☀️')
        : '';

    const toggleFullscreen = () => {
        if (document.fullscreenElement) {
            document.exitFullscreen();
        } else {
            document.documentElement.requestFullscreen().catch(() => {});
        }
    };

    const salvarMetas = async (valores) => {
        for (const [eq, val] of Object.entries(valores)) {
            if (val === '' || val === null) continue;
            const metaNum = parseFloat(val);
            if (isNaN(metaNum) || metaNum < 0) continue;
            const existente = metas.find(m => m.equipe === eq);
            if (existente) {
                await base44.entities.MetaProducaoEquipe.update(existente.id, { meta_pecas: metaNum });
            } else {
                await base44.entities.MetaProducaoEquipe.create({ equipe: eq, meta_pecas: metaNum });
            }
        }
        queryClient.invalidateQueries({ queryKey: ['metas-producao'] });
        toast.success('Metas salvas!');
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center">
                <Loader2 className="w-10 h-10 animate-spin text-sky-500" />
            </div>
        );
    }

    return (
        <VerificarAcesso setor="colagem">
            <AjustarTelaTV dep={`${folhas.length}|${ranking.length}`}>
            <div className="min-h-screen bg-slate-950 text-white px-4 sm:px-6 lg:px-10 py-6 relative overflow-hidden">
                {/* Brilhos de fundo */}
                <div className="fixed -top-40 -left-40 w-[28rem] h-[28rem] bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
                <div className="fixed -bottom-40 -right-40 w-[28rem] h-[28rem] bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

                <div className="max-w-[1600px] mx-auto relative">
                    {/* Cabeçalho */}
                    <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6">
                        <div className="flex items-center gap-3">
                            <Link
                                to={createPageUrl('AAAHome')}
                                onClick={() => {
                                    // Sai da tela cheia — a sidebar (borda esquerda) volta junto
                                    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
                                }}
                            >
                                <Button variant="outline" size="icon" className="border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300">
                                    <ArrowLeft className="w-5 h-5" />
                                </Button>
                            </Link>
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-lg shadow-blue-500/30 shrink-0">
                                <BarChart3 className="w-7 h-7 text-white" />
                            </div>
                            <div>
                                <h1 className="text-2xl sm:text-3xl font-black tracking-tight bg-gradient-to-r from-white via-sky-100 to-sky-400 bg-clip-text text-transparent">
                                    PRODUTIVIDADE DAS EQUIPES - PCP
                                </h1>
                                <p className="text-base text-slate-400">Painel da Fábrica • Colagem{turnoLabel && ` • ${turnoLabel}`}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="text-right">
                                <p className="text-3xl font-black tabular-nums">{format(agora, 'HH:mm:ss')}</p>
                                <p className="text-sm text-slate-400">{format(agora, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR })}</p>
                            </div>
                            <Button
                                onClick={() => setMetasOpen(true)}
                                className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 h-11"
                            >
                                <Target className="w-4 h-4 mr-2" /> Metas
                            </Button>
                            <Button
                                onClick={toggleFullscreen}
                                variant="outline"
                                className="border-slate-700 bg-slate-900 hover:bg-slate-800 h-11"
                            >
                                {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                            </Button>
                        </div>
                    </header>

                    {folhas.length === 0 ? (
                        <div className="flex items-center justify-center py-32">
                            <p className="text-white font-black text-3xl">Sem folhas abertas no momento</p>
                        </div>
                    ) : ranking.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-32 text-center">
                            <motion.div
                                animate={{ scale: [1, 1.05, 1] }}
                                transition={{ repeat: Infinity, duration: 2 }}
                                className="w-24 h-24 rounded-3xl bg-slate-900 border border-slate-700 flex items-center justify-center mb-6"
                            >
                                <Boxes className="w-12 h-12 text-slate-600" />
                            </motion.div>
                            <h2 className="text-2xl font-black text-slate-300">Aguardando lançamentos de produção...</h2>
                            <p className="text-slate-500 mt-2">As equipes aparecem aqui assim que a folha do dia receber lançamentos.</p>
                        </div>
                    ) : (
                        <>
                            {/* Carrossel — uma equipe por vez, 10 segundos cada */}
                            <CarrosselEquipes equipes={equipesAtivas} />

                            {/* Totais gerais */}
                            <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
                                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
                                    <div className="flex items-center gap-2 text-slate-400 text-base font-bold uppercase tracking-wider"><Users className="w-5 h-5" /> Equipes</div>
                                    <p className="text-4xl font-black mt-2">{ranking.length}</p>
                                </div>
                                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
                                    <div className="flex items-center gap-2 text-slate-400 text-base font-bold uppercase tracking-wider"><Package className="w-5 h-5" /> Peças (dia)</div>
                                    <p className="text-4xl font-black mt-2 text-sky-400">{fmt(totalPecas)}</p>
                                </div>
                                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
                                    <div className="flex items-center gap-2 text-slate-400 text-base font-bold uppercase tracking-wider"><Boxes className="w-5 h-5" /> M³ (dia)</div>
                                    <p className="text-4xl font-black mt-2 text-emerald-400">{fmt(totalM3, 3)}</p>
                                </div>
                                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
                                    <div className="flex items-center gap-2 text-slate-400 text-base font-bold uppercase tracking-wider"><Layers className="w-5 h-5" /> Camadas (dia)</div>
                                    <p className="text-4xl font-black mt-2 text-orange-400">{fmt(totalCamadas)}</p>
                                    <div className="mt-3 h-3 rounded-full bg-slate-800 overflow-hidden">
                                        <div
                                            className="h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-300"
                                            style={{ width: `${Math.min(pctCamadasDia, 100)}%` }}
                                        />
                                    </div>
                                    <p className="text-sm text-slate-500 mt-1.5 font-semibold">
                                        Meta: {fmt(META_CAMADAS_DIA)}/equipe • Total: {fmt(metaCamadasTotal)} ({Math.round(pctCamadasDia)}%)
                                    </p>
                                </div>
                                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
                                    <div className="flex items-center gap-2 text-slate-400 text-base font-bold uppercase tracking-wider"><Target className="w-5 h-5" /> Meta média</div>
                                    <p className={`text-4xl font-black mt-2 ${metaMedia !== null && metaMedia >= 100 ? 'text-emerald-400' : 'text-amber-400'}`}>
                                        {metaMedia !== null ? `${Math.round(metaMedia)}%` : '—'}
                                    </p>
                                    {metaMedia !== null && (
                                        <>
                                            <div className="mt-3 h-3 rounded-full bg-slate-800 overflow-hidden">
                                                <div
                                                    className={`h-full rounded-full bg-gradient-to-r ${metaMedia >= 100 ? 'from-emerald-500 to-emerald-300' : metaMedia >= 70 ? 'from-amber-500 to-amber-300' : 'from-rose-600 to-rose-400'}`}
                                                    style={{ width: `${Math.min(metaMedia, 100)}%` }}
                                                />
                                            </div>
                                            <p className={`text-sm mt-1.5 font-semibold ${metaMedia >= 100 ? 'text-emerald-300' : metaMedia >= 70 ? 'text-amber-300' : 'text-rose-300'}`}>
                                                {metaMedia >= 100 ? '🎉 Meta cumprida!' : `${Math.round(metaMedia)}% da meta cumprida até agora`}
                                            </p>
                                        </>
                                    )}
                                </div>
                            </div>
                        </>
                    )}

                    {/* Status de atualização — rodapé centralizado */}
                    <StatusAtualizacao atualizando={isFetching} />
                </div>

                <DialogMetas
                    open={metasOpen}
                    onOpenChange={setMetasOpen}
                    equipes={TODAS_EQUIPES}
                    metasAtuais={metasMap}
                    onSalvar={salvarMetas}
                />
            </div>
            </AjustarTelaTV>
        </VerificarAcesso>
    );
}