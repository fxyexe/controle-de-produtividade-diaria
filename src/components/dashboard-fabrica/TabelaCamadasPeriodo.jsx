import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { base44 } from '@/api/base44Client';
import { calcularMetricasFolha } from '@/lib/calculosProducao';

const fmt = (n) => (n || 0).toLocaleString('pt-BR');

// Ciclo de fechamento: do dia 26 de um mês ao dia 26 do mês seguinte.
// Ex.: em 23/12 o período é 26/11 → 26/12.
const calcularPeriodo = () => {
    const hoje = new Date();
    const inicio = new Date(hoje.getFullYear(), hoje.getMonth() - (hoje.getDate() >= 26 ? 0 : 1), 26);
    const fim = new Date(inicio.getFullYear(), inicio.getMonth() + 1, 26);
    return {
        inicioISO: format(inicio, 'yyyy-MM-dd'),
        fimISO: format(fim, 'yyyy-MM-dd'),
        inicioLabel: format(inicio, 'dd/MM/yyyy'),
        fimLabel: format(fim, 'dd/MM/yyyy'),
    };
};

export default function TabelaCamadasPeriodo() {
    const periodo = useMemo(calcularPeriodo, []);

    const { data: folhasBrutas = [] } = useQuery({
        queryKey: ['folhas-camadas-periodo', periodo.inicioISO, periodo.fimISO],
        queryFn: async () => {
            const page = await base44.entities.FolhaProdutividade.filter(
                { data: { $gte: periodo.inicioISO, $lte: periodo.fimISO } },
                { sort: 'data', limit: 500 }
            );
            return page.items || [];
        },
        refetchInterval: 60000,
    });

    // Folhas originais englobadas por uma mesclada não podem ser somadas em dobro
    const linhas = useMemo(() => {
        const cobertas = new Set();
        folhasBrutas.forEach(f => (f.folhas_originais || []).forEach(id => cobertas.add(id)));
        const acc = {};
        folhasBrutas.filter(f => !cobertas.has(f.id)).forEach(f => {
            const camadasPorEquipe = {};
            (f.equipes || []).forEach(c => {
                const n = Number(c.camadas);
                if (c.numero && n > 0) camadasPorEquipe[c.numero] = n;
            });
            const metricas = calcularMetricasFolha(f);
            Object.entries(metricas).forEach(([eq, d]) => {
                if (!acc[eq]) acc[eq] = { eq, pecas: 0, camadas: 0 };
                acc[eq].pecas += d.pecas;
                acc[eq].camadas += d.pecas * (camadasPorEquipe[eq] || 0);
            });
        });
        return Object.values(acc)
            .filter(l => l.pecas > 0)
            .sort((a, b) => parseInt(a.eq) - parseInt(b.eq));
    }, [folhasBrutas]);

    const totalPecas = linhas.reduce((s, l) => s + l.pecas, 0);
    const totalCamadas = linhas.reduce((s, l) => s + l.camadas, 0);

    return (
        <div className="mt-6 rounded-lg bg-white border border-slate-300 shadow-lg overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-300 bg-slate-100">
                <h2 className="text-base sm:text-lg font-bold text-slate-800 uppercase tracking-wide">
                    Camadas por rolo
                </h2>
                <p className="text-sm font-semibold text-slate-600 tabular-nums">
                    {periodo.inicioLabel} a {periodo.fimLabel}
                </p>
            </div>

            {linhas.length === 0 ? (
                <p className="px-4 py-8 text-center text-slate-500 font-semibold">
                    Sem produção lançada neste período.
                </p>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-sm sm:text-base">
                        <thead>
                            <tr className="bg-slate-200 text-slate-700">
                                <th className="px-4 py-2 text-left font-bold uppercase tracking-wide border border-slate-300">Rolo</th>
                                <th className="px-4 py-2 text-right font-bold uppercase tracking-wide border border-slate-300">Peças</th>
                                <th className="px-4 py-2 text-right font-bold uppercase tracking-wide border border-slate-300">Camadas</th>
                            </tr>
                        </thead>
                        <tbody>
                            {linhas.map((l, i) => (
                                <tr key={l.eq} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                                    <td className="px-4 py-2 font-bold text-slate-800 border border-slate-300 tabular-nums">{l.eq}</td>
                                    <td className="px-4 py-2 text-right text-slate-700 border border-slate-300 tabular-nums">{fmt(l.pecas)}</td>
                                    <td className="px-4 py-2 text-right font-bold text-slate-900 border border-slate-300 tabular-nums">{fmt(l.camadas)}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            <tr className="bg-slate-800 text-white">
                                <td className="px-4 py-2 font-bold uppercase border border-slate-700">Total</td>
                                <td className="px-4 py-2 text-right font-bold tabular-nums border border-slate-700">{fmt(totalPecas)}</td>
                                <td className="px-4 py-2 text-right font-bold tabular-nums border border-slate-700">{fmt(totalCamadas)}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            )}
        </div>
    );
}