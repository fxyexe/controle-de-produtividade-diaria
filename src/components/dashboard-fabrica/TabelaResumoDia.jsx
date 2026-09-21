import React from 'react';
import { Trophy, CheckCircle2, TrendingDown } from 'lucide-react';

const fmt = (n, dec = 0) => (n || 0).toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
const medalhas = ['🥇', '🥈', '🥉'];
const cores = ['text-amber-300', 'text-slate-300', 'text-orange-400'];

// Tela final do carrossel do dashboard: top 3 do dia + totais de peças, M³
// e camadas contra a meta diária (se foi batida ou não)
export default function TabelaResumoDia({ ranking, totalPecas, totalM3, totalCamadas, metaCamadasTotal }) {
    // Top 3 melhores produções do dia — ordenado por camadas produzidas
    const top3 = [...ranking]
        .sort((a, b) => (b.camadasProduzidas || 0) - (a.camadasProduzidas || 0))
        .slice(0, 3);
    const metaBatida = metaCamadasTotal > 0 && totalCamadas >= metaCamadasTotal;
    const pctMeta = metaCamadasTotal > 0 ? (totalCamadas / metaCamadasTotal) * 100 : 0;

    return (
        <div className="rounded-3xl border border-slate-800 bg-slate-900/60 overflow-hidden px-6 sm:px-10 py-6 sm:py-8">
            <div className="flex items-center justify-between border-b border-slate-800 pb-5 mb-6">
                <h2 className="text-3xl sm:text-4xl font-black tracking-tight bg-gradient-to-r from-white via-amber-100 to-amber-400 bg-clip-text text-transparent">
                    RESUMO DO DIA
                </h2>
                <span className="text-sm font-bold text-slate-400 uppercase tracking-widest">Totais de todas as equipes</span>
            </div>

            {/* Ranking — Top 3 do dia */}
            <div className="mb-8">
                <div className="flex items-center gap-2 text-slate-400 text-lg font-black uppercase tracking-wider mb-4">
                    <Trophy className="w-6 h-6 text-amber-400" /> Top 3 — Melhores Produções do Dia
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {top3.map((t, i) => {
                        const mat = t.materiais?.[0];
                        return (
                            <div key={t.eq} className="flex items-center gap-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-4 sm:p-5">
                                <span className="text-5xl leading-none">{medalhas[i]}</span>
                                <div className="min-w-0 flex-1">
                                    <p className={`text-2xl font-black ${cores[i]}`}>Equipe {t.eq}</p>
                                    <p className="text-base text-slate-400 truncate">
                                        {mat ? [mat.dimensao, mat.qualidade].filter(Boolean).join(' • ') : '—'}
                                    </p>
                                    <p className="text-lg text-slate-200 font-bold mt-0.5">
                                        {fmt(t.camadasProduzidas)} camadas • {fmt(t.pecas)} peças
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Totais do dia × meta diária de camadas */}
            <table className="w-full border-collapse">
                <thead>
                    <tr className="border-b-2 border-slate-700 text-slate-400 text-base uppercase tracking-wider">
                        <th className="py-3 px-4 text-left font-black">Total de Peças</th>
                        <th className="py-3 px-4 text-left font-black">Total M³</th>
                        <th className="py-3 px-4 text-left font-black">Camadas Produzidas</th>
                        <th className="py-3 px-4 text-left font-black">Meta Diária de Camadas</th>
                        <th className="py-3 px-4 text-center font-black">Status da Meta</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td className="py-4 px-4 text-5xl font-black text-sky-400">{fmt(totalPecas)}</td>
                        <td className="py-4 px-4 text-5xl font-black text-emerald-400">{fmt(totalM3, 3)}</td>
                        <td className="py-4 px-4 text-5xl font-black text-orange-400">{fmt(totalCamadas)}</td>
                        <td className="py-4 px-4 text-5xl font-black text-slate-200">{fmt(metaCamadasTotal)}</td>
                        <td className="py-4 px-4 text-center">
                            {metaBatida ? (
                                <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 border border-emerald-500/40 px-5 py-2.5 text-3xl font-black text-emerald-400">
                                    <CheckCircle2 className="w-8 h-8" /> META BATIDA!
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-2 rounded-full bg-amber-500/10 border border-amber-500/40 px-5 py-2.5 text-3xl font-black text-amber-400">
                                    <TrendingDown className="w-8 h-8" /> {Math.round(pctMeta)}%
                                </span>
                            )}
                        </td>
                    </tr>
                </tbody>
            </table>
            <div className="mt-4 h-3 rounded-full bg-slate-800 overflow-hidden">
                <div
                    className={`h-full rounded-full bg-gradient-to-r ${metaBatida ? 'from-emerald-500 to-emerald-300' : 'from-orange-500 to-amber-300'}`}
                    style={{ width: `${Math.min(pctMeta, 100)}%` }}
                />
            </div>
            <p className="text-sm text-slate-500 mt-1.5 font-semibold">
                {Math.round(pctMeta)}% da meta diária cumprida
            </p>
        </div>
    );
}