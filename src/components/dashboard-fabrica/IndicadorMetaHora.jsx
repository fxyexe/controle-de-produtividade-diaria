import React from 'react';

// Meta fixa de camadas por hora (10.000 do dia ÷ 9h de turno ≈ 1.112)
export const META_CAMADAS_HORA = 1112;

const fmt = (n, dec = 0) => (n || 0).toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });

/**
 * Meta por hora de camadas: 1.112 camadas/hora (equivale a 1112 ÷ nº de
 * camadas em peças). Cada hora mostra quanto foi feito e o saldo da hora;
 * o saldo que sobra carrega para a hora seguinte — se a hora não bateu a
 * meta mas tinha saldo acumulado, ela aparece POSITIVA (verde) indicando
 * quanto consumiu da(s) hora(s) anterior(es) e quanto ainda sobrou.
 * Visual irmão do IndicadorCamadas (meta 10.000), em azul para não confundir.
 *
 * serie: [{ hora, feito, saldoHora }] — saldoHora = feito - 1112
 */
export default function IndicadorMetaHora({ camadas, serie = [], saldoTotal = 0, destaque = false }) {
    if (!camadas) return null;

    const metaPecasHora = META_CAMADAS_HORA / camadas;

    // Saldo acumulado hora a hora: o que sobra numa hora cobre o déficit da próxima
    let saldoAcum = 0;
    const itens = serie.map(s => {
        const saldoHora = s.saldoHora !== undefined ? s.saldoHora : (s.feito || 0) - META_CAMADAS_HORA;
        const saldoAntes = saldoAcum;
        saldoAcum += saldoHora;
        // quanto esta hora precisou tirar do saldo das horas anteriores
        const consumiu = saldoHora < 0 && saldoAntes > 0 ? Math.min(saldoAntes, -saldoHora) : 0;
        return { ...s, saldoHora, saldoAntes, saldoApos: saldoAcum, consumiu, positivo: saldoAcum >= 0 };
    });
    const saldoFinal = saldoTotal !== undefined ? saldoTotal : saldoAcum;
    const positivo = saldoFinal >= 0;
    const corSaldo = positivo ? 'text-emerald-400' : 'text-rose-400';
    const rotuloSaldo = positivo ? 'text-emerald-300' : 'text-rose-300';

    // Tamanhos — grande no modo TV/carrossel, médio no card compacto
    const tamTitulo = destaque ? "text-3xl" : "text-sm";
    const tamSub = destaque ? "text-2xl" : "text-xs";
    const tamRotuloSaldo = destaque ? "text-xl" : "text-[10px]";
    const tamSaldo = destaque ? "text-5xl" : "text-3xl";
    const tamCel = destaque ? "text-2xl" : "text-xs";
    const tamDetalhe = destaque ? "text-xl" : "text-[10px]";

    return (
        <div className={`relative mt-2 overflow-hidden rounded-2xl border border-sky-400/40 bg-gradient-to-br from-slate-800/70 via-slate-900/60 to-slate-900/90 ${destaque ? 'p-4' : 'p-2.5'}`}>
            <div className={`flex ${destaque ? 'flex-col items-center text-center gap-2' : 'items-center justify-between gap-3'}`}>
                <div>
                    <p className={`font-black uppercase tracking-widest text-slate-400 leading-none ${tamTitulo}`}>
                        Meta/hora ({camadas}C)
                    </p>
                    <p className={`text-sky-300/80 font-semibold mt-0.5 ${tamSub}`}>
                        {fmt(META_CAMADAS_HORA)} camadas/h = {fmt(Math.round(metaPecasHora))} pçs/h
                    </p>
                </div>
                <div className="leading-none">
                    <p className={`font-bold uppercase tracking-widest ${rotuloSaldo} ${tamRotuloSaldo}`}>
                        Saldo p/ próximas horas
                    </p>
                    <p className={`font-black tabular-nums ${corSaldo} ${tamSaldo}`}>
                        {positivo ? '+' : ''}{fmt(saldoFinal)}
                    </p>
                </div>
            </div>

            {itens.length > 0 && (
                <div className={`mt-3 overflow-hidden rounded-xl border border-sky-400/25 ${destaque ? '' : 'text-xs'}`}>
                    <table className="w-full tabular-nums">
                        <thead>
                            <tr className={`bg-sky-400/15 text-slate-300 ${destaque ? 'text-xl' : 'text-[10px]'}`}>
                                <th className={`px-2 py-1.5 text-left font-bold uppercase tracking-wider whitespace-nowrap ${tamDetalhe}`}>Hora</th>
                                <th className={`px-2 py-1.5 text-right font-bold uppercase tracking-wider whitespace-nowrap ${tamDetalhe}`}>Camadas</th>
                                <th className={`px-2 py-1.5 text-right font-bold uppercase tracking-wider whitespace-nowrap ${tamDetalhe}`}>Peças</th>
                                <th className={`px-2 py-1.5 text-right font-bold uppercase tracking-wider whitespace-nowrap ${tamDetalhe}`}>Saldo/h</th>
                                <th className={`px-3 py-1.5 text-left font-bold uppercase tracking-wider ${tamDetalhe}`}>Observação</th>
                            </tr>
                        </thead>
                        <tbody className={tamCel}>
                            {itens.map(s => (
                                <tr
                                    key={s.hora}
                                    className={`border-t border-sky-400/10 ${s.positivo ? 'bg-emerald-500/[0.07]' : 'bg-rose-500/[0.07]'}`}
                                >
                                    <td className="px-2 py-1.5 font-bold text-slate-200 whitespace-nowrap">{s.hora}</td>
                                    <td className="px-2 py-1.5 text-right font-black text-slate-100 whitespace-nowrap">
                                        {fmt(s.feito)}
                                        <span className="font-bold text-slate-500"> / {fmt(s.metaHora || Math.round(metaPecasHora * (camadas || 1)))}</span>
                                    </td>
                                    <td className="px-2 py-1.5 text-right font-bold text-slate-400 whitespace-nowrap">
                                        {fmt(s.pecas)}
                                        <span className="text-slate-500"> / {fmt(s.metaPecasHora || Math.round(metaPecasHora))}</span>
                                    </td>
                                    <td className={`px-2 py-1.5 text-right font-black whitespace-nowrap ${s.saldoHora >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                                        {s.saldoHora >= 0 ? '+' : ''}{fmt(s.saldoHora)}
                                    </td>
                                    <td className={`px-3 py-1.5 font-bold ${tamDetalhe} ${
                                        s.consumiu > 0 && s.saldoApos >= 0 ? 'text-emerald-300'
                                        : s.consumiu > 0 ? 'text-rose-300'
                                        : s.positivo ? 'text-slate-400'
                                        : 'text-rose-300'
                                    }`}>
                                        {s.consumiu > 0 && s.saldoApos >= 0
                                            ? `✓ usou ${fmt(s.consumiu)} da hora anterior · sobrou +${fmt(s.saldoApos)}`
                                            : s.consumiu > 0
                                                ? `✗ usou ${fmt(s.consumiu)} da hora anterior · faltou ${fmt(-s.saldoApos)}`
                                                : s.positivo
                                                    ? `saldo ${s.saldoApos >= 0 ? '+' : ''}${fmt(s.saldoApos)}`
                                                    : `faltou ${fmt(-s.saldoApos)}`}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}