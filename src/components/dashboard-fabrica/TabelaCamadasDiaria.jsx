import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format, addDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { base44 } from '@/api/base44Client';
import { calcularPeriodoCiclo } from '@/components/dashboard-fabrica/periodoCiclo';

const fmt = (n) => (n || 0).toLocaleString('pt-BR');
const diaISO = (v) => String(v || '').slice(0, 10);

// Planilha de camadas: uma linha por dia do ciclo 26 → 26 e uma coluna por equipe,
// com o total do dia e o total do período por equipe.
export default function TabelaCamadasDiaria() {
    const periodo = useMemo(calcularPeriodoCiclo, []);

    const { data: folhasBrutas = [], isLoading } = useQuery({
        queryKey: ['folhas-camadas-diaria', periodo.inicioISO, periodo.fimISO],
        queryFn: async () => {
            const page = await base44.entities.FolhaProdutividade.filter(
                { data: { $gte: periodo.inicioISO, $lte: periodo.fimISO } },
                { sort: 'data', limit: 500 }
            );
            return page.items || [];
        },
        refetchInterval: 60000,
    });

    const { dias, equipes, porDia, totalEquipe, totalGeral } = useMemo(() => {
        // Folhas originais englobadas por uma mesclada não podem ser somadas em dobro
        const cobertas = new Set();
        folhasBrutas.forEach(f => (f.folhas_originais || []).forEach(id => cobertas.add(id)));
        const validas = folhasBrutas.filter(f => !cobertas.has(f.id));

        const acc = {};
        validas.forEach(f => {
            const dia = diaISO(f.data);
            if (!dia) return;
            // Camadas configuradas por equipe nesta folha (3/5/7/9/11/13)
            const camadasPorEquipe = {};
            (f.equipes || []).forEach(c => {
                const n = Number(c.camadas);
                if (c.numero && n > 0) camadasPorEquipe[c.numero] = n;
            });
            Object.entries(camadasPorEquipe).forEach(([eq, camadas]) => {
                const pecas = (f.producao || []).reduce((s, r) => s + (Number(r[`equipe${eq}`]) || 0), 0);
                if (!pecas) return;
                if (!acc[dia]) acc[dia] = {};
                acc[dia][eq] = (acc[dia][eq] || 0) + pecas * camadas;
            });
        });

        const listaDias = [];
        for (let d = new Date(periodo.inicio); d <= periodo.fim; d = addDays(d, 1)) {
            listaDias.push(format(d, 'yyyy-MM-dd'));
        }

        const listaEquipes = [...new Set(validas.flatMap(f => (f.equipes || []).map(c => c.numero).filter(Boolean)))]
            .sort((a, b) => parseInt(a) - parseInt(b));

        const totalEq = {};
        listaEquipes.forEach(eq => {
            totalEq[eq] = listaDias.reduce((s, dia) => s + (acc[dia]?.[eq] || 0), 0);
        });
        const geral = listaEquipes.reduce((s, eq) => s + totalEq[eq], 0);

        return { dias: listaDias, equipes: listaEquipes, porDia: acc, totalEquipe: totalEq, totalGeral: geral };
    }, [folhasBrutas, periodo]);

    return (
        <div className="rounded-lg bg-white border border-slate-300 overflow-hidden">
            <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-300 bg-slate-100 shrink-0">
                <div>
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                        Camadas por dia e por equipe {isLoading && '• carregando...'}
                    </p>
                    <p className="text-[11px] text-slate-400">Peças lançadas na folha × camadas do material de cada equipe</p>
                </div>
                <p className="text-sm font-semibold text-slate-700 tabular-nums">
                    {periodo.inicioLabel} a {periodo.fimLabel}
                </p>
            </div>

            <div className="overflow-auto max-h-[68vh]">
                <table className="border-collapse text-xs tabular-nums">
                    <thead className="sticky top-0 z-20">
                        <tr className="bg-slate-200 text-slate-700">
                            <th className="sticky left-0 z-30 bg-slate-200 px-3 py-2 text-left font-bold uppercase border border-slate-300 whitespace-nowrap">Dia</th>
                            {equipes.map(eq => (
                                <th key={eq} className="px-3 py-2 text-right font-bold border border-slate-300 whitespace-nowrap">{eq}</th>
                            ))}
                            <th className="px-3 py-2 text-right font-bold uppercase border border-slate-300 bg-slate-300 whitespace-nowrap">Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        {dias.map((dia, i) => {
                            const valores = porDia[dia] || {};
                            const totalDia = equipes.reduce((s, eq) => s + (valores[eq] || 0), 0);
                            const dataDia = new Date(`${dia}T12:00:00`);
                            const fimDeSemana = [0, 6].includes(dataDia.getDay());
                            return (
                                <tr key={dia} className={i % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                                    <td className={`sticky left-0 z-10 px-3 py-1.5 font-bold border border-slate-300 whitespace-nowrap ${fimDeSemana ? 'bg-slate-100 text-slate-500' : 'bg-inherit text-slate-800'}`}>
                                        {format(dataDia, 'dd/MM')}
                                        <span className="ml-1 text-[10px] font-normal text-slate-400 uppercase">
                                            {format(dataDia, 'EE', { locale: ptBR })}
                                        </span>
                                    </td>
                                    {equipes.map(eq => {
                                        const v = valores[eq] || 0;
                                        return (
                                            <td key={eq} className={`px-3 py-1.5 text-right border border-slate-300 ${v ? 'text-slate-800 font-semibold' : 'text-slate-300'}`}>
                                                {v ? fmt(v) : '–'}
                                            </td>
                                        );
                                    })}
                                    <td className="px-3 py-1.5 text-right font-bold text-slate-900 border border-slate-300 bg-slate-100">
                                        {totalDia ? fmt(totalDia) : '–'}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                    <tfoot className="sticky bottom-0 z-20">
                        <tr className="bg-slate-800 text-white">
                            <td className="sticky left-0 z-30 bg-slate-800 px-3 py-2 font-bold uppercase border border-slate-700 whitespace-nowrap">Total</td>
                            {equipes.map(eq => (
                                <td key={eq} className="px-3 py-2 text-right font-bold border border-slate-700 whitespace-nowrap">
                                    {fmt(totalEquipe[eq])}
                                </td>
                            ))}
                            <td className="px-3 py-2 text-right font-bold border border-slate-700 bg-slate-900 whitespace-nowrap">
                                {fmt(totalGeral)}
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    );
}