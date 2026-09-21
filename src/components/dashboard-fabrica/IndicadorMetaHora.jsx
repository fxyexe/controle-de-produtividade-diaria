import React from 'react';

// Meta fixa de camadas por hora (10.000 do dia ÷ 9h de turno ≈ 1.112)
export const META_CAMADAS_HORA = 1112;

const fmt = (n, dec = 0) => (n || 0).toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });

/**
 * Meta por hora de camadas: 1.112 camadas/hora (equivale a 1112 ÷ nº de
 * camadas em peças). Mostra hora a hora quanto foi feito, o saldo da hora
 * (verde se bateu, vermelho se não) e o saldo acumulado que carrega para
 * a próxima hora. Visual irmão do IndicadorCamadas (meta 10.000), em azul
 * para não confundir um com o outro.
 *
 * serie: [{ hora, feito, saldoHora }] — saldoHora = feito - 1112
 */
export default function IndicadorMetaHora({ camadas, serie = [], saldoTotal = 0, destaque = false }) {
    if (!camadas) return null;

    const metaPecasHora = META_CAMADAS_HORA / camadas;
    const positivo = saldoTotal >= 0;
    const corSaldo = positivo ? 'text-emerald-400' : 'text-rose-400';
    const rotuloSaldo = positivo ? 'text-emerald-300' : 'text-rose-300';

    // Tamanhos — grande no modo TV/carrossel, médio no card compacto
    const tamTitulo = destaque ? "text-xl" : "text-sm";
    const tamSub = destaque ? "text-lg" : "text-xs";
    const tamRotuloSaldo = destaque ? "text-sm" : "text-[10px]";
    const tamSaldo = destaque ? "text-5xl" : "text-3xl";
    const tamChip = destaque ? "text-xl" : "text-xs";
    const tamLegenda = destaque ? "text-base" : "text-[10px]";

    return (
        <div className="relative mt-2 overflow-hidden rounded-2xl border border-sky-400/40 bg-gradient-to-br from-slate-800/70 via-slate-900/60 to-slate-900/90 p-2.5">
            <div className={`flex ${destaque ? 'flex-col items-center text-center gap-1' : 'items-center justify-between gap-3'}`}>
                <div>
                    <p className={`font-black uppercase tracking-widest text-slate-400 leading-none ${tamTitulo}`}>
                        Meta/hora ({camadas}C)
                    </p>
                    <p className={`text-sky-300/80 font-semibold mt-0.5 ${tamSub}`}>
                        {fmt(META_CAMADAS_HORA)} camadas/h = {fmt(metaPecasHora, 1)} pçs/h
                    </p>
                </div>
                <div className="leading-none">
                    <p className={`font-bold uppercase tracking-widest ${rotuloSaldo} ${tamRotuloSaldo}`}>
                        Saldo p/ próximas horas
                    </p>
                    <p className={`font-black tabular-nums ${corSaldo} ${tamSaldo}`}>
                        {positivo ? '+' : ''}{fmt(saldoTotal)}
                    </p>
                </div>
            </div>

            {serie.length > 0 && (
                <>
                    <div className={`mt-2 flex flex-wrap ${destaque ? 'justify-center gap-2.5' : 'gap-1.5'}`}>
                        {serie.map(s => {
                            const dentro = s.feito >= META_CAMADAS_HORA;
                            return (
                                <div
                                    key={s.hora}
                                    className={`rounded-lg border px-2.5 py-1.5 text-center ${tamChip} ${
                                        dentro
                                            ? 'border-emerald-400/30 bg-emerald-500/10'
                                            : 'border-rose-400/30 bg-rose-500/10'
                                    }`}
                                >
                                    <p className="font-bold text-slate-300 leading-none">{s.hora}</p>
                                    <p className="font-black tabular-nums text-slate-100 leading-tight">{fmt(s.feito)}</p>
                                    <p className={`font-bold tabular-nums leading-tight ${dentro ? 'text-emerald-300' : 'text-rose-300'}`}>
                                        {s.saldoHora >= 0 ? '+' : ''}{fmt(s.saldoHora)}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                    <p className={`mt-1.5 text-center text-slate-500 font-semibold ${tamLegenda}`}>
                        cada hora: feito (camadas) • saldo da hora ({fmt(META_CAMADAS_HORA)}/h)
                    </p>
                </>
            )}
        </div>
    );
}