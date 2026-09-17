import React, { useEffect, useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { ArrowLeft, BarChart3, Maximize2, Minimize2, Target, Loader2, Users, Package, Boxes } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { createPageUrl } from '@/utils';
import VerificarAcesso from '@/components/VerificarAcesso';
import CardEquipe from '@/components/dashboard-fabrica/CardEquipe';
import DialogMetas from '@/components/dashboard-fabrica/DialogMetas';
import StatusAtualizacao from '@/components/dashboard-fabrica/StatusAtualizacao';
import AjustarTelaTV from '@/components/dashboard-fabrica/AjustarTelaTV';
import { calcularMetricasFolha, EQUIPES_DIA, EQUIPES_NOITE, HORAS_DIA, HORAS_NOITE } from '@/lib/calculosProducao';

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

    const { data: folhas = [], isLoading, isFetching } = useQuery({
        queryKey: ['folhas-hoje', datasParaQuery.join(',')],
        queryFn: () => base44.entities.FolhaProdutividade.filter({ data: { $in: datasParaQuery }, status: 'em_andamento' }, 'numero_folha'),
        refetchInterval: 15000,
    });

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
            Object.entries(metricas).forEach(([eq, d]) => {
                if (!acc[eq]) acc[eq] = { pecas: 0, m3: 0, capa: 0, rt: 0, materiais: {}, horas: {}, turno: turnoFolha };
                const a = acc[eq];
                a.pecas += d.pecas;
                a.m3 += d.m3;
                a.capa += d.capa;
                a.rt += d.rt;
                (d.materiais || []).forEach(mat => {
                    if (!a.materiais[mat.dimensao]) a.materiais[mat.dimensao] = { dimensao: mat.dimensao, pecas: 0, m3: 0 };
                    a.materiais[mat.dimensao].pecas += mat.pecas;
                    a.materiais[mat.dimensao].m3 += mat.m3;
                });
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
                });
            });
        });
        Object.values(acc).forEach(a => {
            a.materiais = Object.values(a.materiais).sort((x, y) => y.pecas - x.pecas);
            const horasTurno = a.turno === 'noite' ? HORAS_NOITE : HORAS_DIA;
            // Apenas as horas com lançamento real entram na média e no gráfico
            a.serie = horasTurno
                .filter(h => a.horas[h]?.lancado)
                .map(h => ({ hora: h, valor: a.horas[h].valor }));
            a.lancadas = a.serie.length;
            a.restantes = Math.max(horasTurno.length - a.lancadas, 0);
            a.media = a.lancadas > 0 ? a.pecas / a.lancadas : 0;
            a.previsao = a.restantes > 0 ? a.pecas + a.media * a.restantes : a.pecas;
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

    const top3 = ranking.slice(0, 3);
    // Demais equipes ordenadas pela numeração da equipe, em ordem crescente
    const demais = [...ranking.slice(3)].sort((a, b) => parseInt(a.eq) - parseInt(b.eq));
    const totalPecas = ranking.reduce((acc, t) => acc + t.pecas, 0);
    const totalM3 = ranking.reduce((acc, t) => acc + t.m3, 0);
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
            <AjustarTelaTV dep={`${folhas.length}|${ranking.length}|${isFetching}`}>
            <div className="min-h-screen bg-slate-950 text-white px-4 sm:px-6 lg:px-10 py-6 relative overflow-hidden">
...
            </div>
            </AjustarTelaTV>
        </VerificarAcesso>
    );
}