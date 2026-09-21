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

            {/* Ranking — pódio de premiação (2º, 1º, 3º) */}
            <div className="mb-8">
                <div className="flex items-center gap-2 text-slate-400 text-lg font-black uppercase tracking-wider mb-4">
                    <Trophy className="w-6 h-6 text-amber-400" /> Top 3 — Melhores Produções do Dia
                </div>
                <div className="flex items-end justify-center gap-3 sm:gap-5">
                    {[top3[1], top3[0], top3[2]].filter(Boolean).map((t) => {
                        const pos = top3.indexOf(t);
                        const bloco = [
                            'h-40 bg-gradient-to-b from-amber-400/90 to-amber-600/70 border-amber-300',
                            'h-28 bg-gradient-to-b from-slate-400/80 to-slate-600/60 border-slate-300',
                            'h-20 bg-gradient-to-b from-orange-700/80 to-orange-900/70 border-orange-500',
                        ][pos];
                        return (
                            <div key={t.eq} className="flex-1 max-w-xs flex flex-col items-center">
                                <span className="text-4xl sm:text-5xl leading-none mb-2">{medalhas[pos]}</span>
                                <p className={`${pos === 0 ? 'brilho-ouro text-3xl sm:text-4xl' : `text-xl sm:text-2xl ${cores[pos]}`} font-black`}>
                                    Equipe {t.eq}
                                </p>
                                <div className="w-full px-2 mt-0.5 space-y-0.5 text-center">
                                    {(t.materiais && t.materiais.length > 0 ? t.materiais : [null]).map((m, i) => (
                                        <p key={i} className={`truncate max-w-full ${i === 0 ? 'text-sm sm:text-lg text-slate-200' : 'text-xs sm:text-base text-slate-400'}`}>
                                            {m ? [m.dimensao, m.qualidade, m.contrato].filter(Boolean).join(' • ') : '—'}
                                        </p>
                                    ))}
                                </div>
                                <p className="text-base sm:text-xl text-slate-100 font-bold mt-0.5">
                                    {fmt(t.camadasProduzidas)} camadas
                                </p>
                                <div
                                    className={`w-full mt-3 rounded-t-2xl border-t-4 flex items-center justify-center ${bloco}`}
                                >
                                    <span className="text-5xl sm:text-7xl font-black text-white/90">{pos + 1}º</span>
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