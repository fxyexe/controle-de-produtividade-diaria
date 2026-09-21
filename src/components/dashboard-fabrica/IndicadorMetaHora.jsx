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
    const tamChip = destaque ? "text-2xl" : "text-xs";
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
                <>
                    <div
                        className={`mt-3 grid ${destaque ? 'gap-2' : 'gap-1.5'}`}
                        style={{ gridTemplateColumns: `repeat(${itens.length}, minmax(0, 1fr))` }}
                    >
                        {itens.map(s => (
                            <div
                                key={s.hora}
                                className={`min-w-0 rounded-lg border ${destaque ? 'px-1.5 py-2.5' : 'px-2.5 py-1.5'} text-center ${tamChip} ${
                                    s.positivo
                                        ? 'border-emerald-400/30 bg-emerald-500/10'
                                        : 'border-rose-400/30 bg-rose-500/10'
                                }`}
                            >
                                <p className="font-bold text-slate-300 leading-none">{s.hora}</p>
                                <p className="font-black tabular-nums text-slate-100 leading-tight">
                                    {fmt(s.feito)} cam
                                    <span className="font-bold text-slate-500"> / {fmt(s.metaHora || Math.round(metaPecasHora * (camadas || 1)))}</span>
                                </p>
                                <p className={`font-bold tabular-nums text-slate-400 leading-tight ${tamDetalhe}`}>
                                    {fmt(s.pecas)} pç
                                    <span className="text-slate-500"> / {fmt(s.metaPecasHora || Math.round(metaPecasHora))}</span>
                                </p>
                                <p className={`font-bold tabular-nums leading-tight ${s.saldoHora >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                                    {s.saldoHora >= 0 ? '+' : ''}{fmt(s.saldoHora)}
                                </p>
                                {s.consumiu > 0 && s.saldoApos >= 0 ? (
                                    <p className={`font-bold leading-tight ${tamDetalhe} text-emerald-300`}>
                                        ✓ positivo: usou {fmt(s.consumiu)} da hora anterior · sobrou +{fmt(s.saldoApos)}
                                    </p>
                                ) : s.consumiu > 0 && s.saldoApos < 0 ? (
                                    <p className={`font-bold leading-tight text-rose-300 ${tamDetalhe}`}>
                                        ✗ usou {fmt(s.consumiu)} da hora anterior · faltou {fmt(-s.saldoApos)}
                                    </p>
                                ) : s.positivo ? (
                                    <p className={`font-bold leading-tight text-slate-400 ${tamDetalhe}`}>
                                        saldo {s.saldoApos >= 0 ? '+' : ''}{fmt(s.saldoApos)}
                                    </p>
                                ) : (
                                    <p className={`font-bold leading-tight text-rose-300 ${tamDetalhe}`}>
                                        faltou {fmt(-s.saldoApos)}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}