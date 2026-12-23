import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { format, addDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { calcularPeriodoCiclo } from '@/components/dashboard-fabrica/periodoCiclo';

const fmt = (n) => (n || 0).toLocaleString('pt-BR');
const diaISO = (v) => String(v || '').slice(0, 10);
const DESCRICAO = 'Peças lançadas na folha × camadas do material de cada equipe - PCP';

const TURNOS = [
    { id: 'ambos', label: 'Dia + Noite' },
    { id: 'dia', label: 'Folha Dia' },
    { id: 'noite', label: 'Folha Noite' },
];
const turnoLabel = (t) => TURNOS.find(x => x.id === t)?.label || '';

// Planilha de camadas: uma linha por dia do ciclo 26 → 26 e uma coluna por equipe,
// com o total do dia e o total do período por equipe.
export default function TabelaCamadasDiaria() {
    const periodo = useMemo(calcularPeriodoCiclo, []);
    // Folha do dia ou folha da noite (folhas antigas sem turno contam como dia)
    const [turno, setTurno] = useState('ambos');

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

    const { dias, equipes, porDia, totalEquipe, totalGeral, mediaEquipe, mediaGeral } = useMemo(() => {
        // Folhas originais englobadas por uma mesclada não podem ser somadas em dobro
        const cobertas = new Set();
        folhasBrutas.forEach(f => (f.folhas_originais || []).forEach(id => cobertas.add(id)));
        const semMescla = folhasBrutas.filter(f => !cobertas.has(f.id));
        const validas = semMescla.filter(f => turno === 'ambos' || (f.turno || 'dia') === turno);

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

        // Equipes por turno: dia = 01 a 14, noite = 15 a 28
        const daFaixa = (eq) => {
            const n = parseInt(eq, 10);
            if (!n) return false;
            if (turno === 'dia') return n >= 1 && n <= 14;
            if (turno === 'noite') return n >= 15 && n <= 28;
            return true;
        };
        const listaEquipes = [...new Set(semMescla.flatMap(f => (f.equipes || []).map(c => c.numero).filter(Boolean)))]
            .filter(daFaixa)
            .sort((a, b) => parseInt(a) - parseInt(b));

        const totalEq = {};
        listaEquipes.forEach(eq => {
            totalEq[eq] = listaDias.reduce((s, dia) => s + (acc[dia]?.[eq] || 0), 0);
        });
        const geral = listaEquipes.reduce((s, eq) => s + totalEq[eq], 0);

        // Média do mês: total dividido pelos dias que tiveram lançamento
        const diasComProducao = listaDias.filter(dia => listaEquipes.some(eq => (acc[dia]?.[eq] || 0) > 0)).length || 1;
        const mediaEq = {};
        listaEquipes.forEach(eq => { mediaEq[eq] = totalEq[eq] / diasComProducao; });

        return {
            dias: listaDias,
            equipes: listaEquipes,
            porDia: acc,
            totalEquipe: totalEq,
            totalGeral: geral,
            mediaEquipe: mediaEq,
            mediaGeral: geral / diasComProducao,
        };
    }, [folhasBrutas, periodo, turno]);

    return (
        <div id="print-camadas" className="flex-1 min-h-0 flex flex-col rounded-lg bg-white border border-slate-300 overflow-hidden">
            {/* Cabeçalho de tela */}
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-300 bg-slate-100 print:hidden">
                <div>
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                        Camadas por dia e por equipe {isLoading && '• carregando...'}
                    </p>
                    <p className="text-[11px] text-slate-400">{turnoLabel(turno)} • {DESCRICAO}</p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white p-1">
                        {TURNOS.map(t => (
                            <button
                                key={t.id}
                                onClick={() => setTurno(t.id)}
                                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors ${
                                    turno === t.id
                                        ? 'bg-slate-900 text-white'
                                        : 'text-slate-500 hover:bg-slate-100'
                                }`}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>
                    <p className="text-sm font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                        {periodo.inicioLabel} a {periodo.fimLabel}
                    </p>
                    <Button onClick={() => window.print()} size="sm" className="bg-sky-600 hover:bg-sky-700 h-9">
                        <Printer className="w-4 h-4 mr-2" /> Imprimir A4
                    </Button>
                </div>
            </div>

            {/* Cabeçalho impresso */}
            <div className="hidden print:block px-1 pb-2">
                <p className="text-[13pt] font-bold text-black">
                    PRODUTIVIDADE DAS EQUIPES — CAMADAS POR DIA • {turnoLabel(turno).toUpperCase()}
                </p>
                <p className="text-[9pt] text-black">
                    {periodo.inicioLabel} a {periodo.fimLabel} • {DESCRICAO}
                </p>
            </div>

            <div className="print-scroll flex-1 min-h-0 overflow-auto">
                <table className="w-full table-fixed border-collapse text-xs tabular-nums">
                    <thead className="sticky top-0 z-20">
                        <tr className="bg-slate-200 text-slate-700">
                            <th className="sticky left-0 z-30 w-[92px] bg-slate-200 px-2 py-2 text-left font-bold uppercase border border-slate-300 whitespace-nowrap">Dia</th>
                            {equipes.map(eq => (
                                <th key={eq} className="px-1 py-2 text-right font-bold border border-slate-300">{eq}</th>
                            ))}
                            <th className="w-[92px] px-2 py-2 text-right font-bold uppercase border border-slate-300 bg-slate-300 whitespace-nowrap">Total</th>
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
                                    <td className={`sticky left-0 z-10 px-2 py-1.5 font-bold border border-slate-300 whitespace-nowrap ${fimDeSemana ? 'bg-slate-100 text-slate-500' : 'bg-inherit text-slate-800'}`}>
                                        {format(dataDia, 'dd/MM')}
                                        <span className="ml-1 text-[10px] font-normal text-slate-400 uppercase">
                                            {format(dataDia, 'EE', { locale: ptBR })}
                                        </span>
                                    </td>
                                    {equipes.map(eq => {
                                        const v = valores[eq] || 0;
                                        return (
                                            <td key={eq} className={`px-1 py-1.5 text-right border border-slate-300 ${v ? 'text-slate-800 font-semibold' : 'text-slate-300'}`}>
                                                {v ? fmt(v) : '–'}
                                            </td>
                                        );
                                    })}
                                    <td className="px-2 py-1.5 text-right font-bold text-slate-900 border border-slate-300 bg-slate-100">
                                        {totalDia ? fmt(totalDia) : '–'}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                    <tfoot className="sticky bottom-0 z-20">
                        <tr className="bg-slate-800 text-white">
                            <td className="sticky left-0 z-30 bg-slate-800 px-2 py-2 font-bold uppercase border border-slate-700 whitespace-nowrap">Total</td>
                            {equipes.map(eq => (
                                <td key={eq} className="px-1 py-2 text-right font-bold border border-slate-700">
                                    {fmt(totalEquipe[eq])}
                                </td>
                            ))}
                            <td className="px-2 py-2 text-right font-bold border border-slate-700 bg-slate-900 whitespace-nowrap">
                                {fmt(totalGeral)}
                            </td>
                        </tr>
                        <tr className="bg-slate-100 text-slate-800">
                            <td className="sticky left-0 z-30 bg-slate-100 px-2 py-2 font-bold uppercase border border-slate-300 whitespace-nowrap">Média</td>
                            {equipes.map(eq => (
                                <td key={eq} className="px-1 py-2 text-right font-bold border border-slate-300">
                                    {fmt(Math.round(mediaEquipe[eq] || 0))}
                                </td>
                            ))}
                            <td className="px-2 py-2 text-right font-bold border border-slate-300 bg-slate-200 whitespace-nowrap">
                                {fmt(Math.round(mediaGeral || 0))}
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>

            <style>{`
                @media print {
                    @page { size: A4 landscape; margin: 8mm; }
                    body * { visibility: hidden !important; }
                    #print-camadas, #print-camadas * { visibility: visible !important; }
                    [role="dialog"] {
                        position: static !important;
                        transform: none !important;
                        inset: auto !important;
                        width: auto !important;
                        max-width: none !important;
                        height: auto !important;
                        max-height: none !important;
                        overflow: visible !important;
                        border: 0 !important;
                        box-shadow: none !important;
                        padding: 0 !important;
                        background: #fff !important;
                    }
                    #print-camadas {
                        position: absolute !important;
                        left: 0 !important;
                        top: 0 !important;
                        width: 100% !important;
                        border: 0 !important;
                        border-radius: 0 !important;
                    }
                    #print-camadas .print-scroll {
                        overflow: visible !important;
                        max-height: none !important;
                    }
                    #print-camadas table { width: 100% !important; font-size: 7.5pt !important; }
                    #print-camadas thead { display: table-header-group; }
                    #print-camadas th, #print-camadas td {
                        padding: 1px 3px !important;
                        border: 0.5pt solid #94a3b8 !important;
                    }
                    #print-camadas thead tr, #print-camadas tfoot tr {
                        background: #e2e8f0 !important;
                        color: #000 !important;
                        -webkit-print-color-adjust: exact;
                        print-color-adjust: exact;
                    }
                    #print-camadas tfoot td { background: #e2e8f0 !important; color: #000 !important; }
                }
            `}</style>
        </div>
    );
}