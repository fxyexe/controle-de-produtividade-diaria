import React from 'react';

// Meta fixa de camadas por hora (10.000 do dia ÷ 9h de turno ≈ 1.112)
export const META_CAMADAS_HORA = 1112;

const fmt = (n, dec = 0) => (n || 0).toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });

/**
 * Meta por hora de camadas em TEXTO (sem tabela): um resumo em uma linha
 * (meta/hora + saldo acumulado) seguido de uma linha por hora lançada com
 * camadas, peças, saldo da hora e observação curta. O saldo que sobra carrega
 * para a hora seguinte — se a hora não bateu a meta mas tinha saldo
 * acumulado, aparece POSITIVA (verde) indicando quanto consumiu da(s) hora(s)
 * anterior(es).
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
        const consumiu = saldoHora < 0 && saldoAntes > 0 ? Math.min(saldoAntes, -saldoHora) : 0;
        return { ...s, saldoHora, saldoAntes, saldoApos: saldoAcum, consumiu };
    });
    const saldoFinal = saldoTotal !== undefined ? saldoTotal : saldoAcum;
    const positivo = saldoFinal >= 0;

    const tam = destaque ? 'text-2xl' : 'text-sm';
    const tamObs = destaque ? 'text-xl' : 'text-xs';

    return (
        <div className={`mt-2 font-semibold ${destaque ? 'text-center' : ''}`}>
            <p className={tam}>
                <span className="text-slate-400">Meta/hora ({camadas}C): </span>
                <span className="text-sky-300 font-black">{fmt(META_CAMADAS_HORA)} camadas/h</span>
                <span className="text-slate-500"> = </span>
                <span className="text-sky-300 font-black">{fmt(Math.round(metaPecasHora))} pçs/h</span>
                <span className="text-slate-500"> · </span>
                <span className="text-slate-400">Saldo: </span>
                <span className={`font-black ${positivo ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {positivo ? '+' : ''}{fmt(saldoFinal)}
                </span>
            </p>

            {itens.length > 0 &&
                <div className={`mt-1 space-y-0.5 ${destaque ? 'inline-block text-left' : ''}`}>
                    {itens.map(s => (
                        <p key={s.hora} className={`tabular-nums ${tamObs}`}>
                            <span className="font-bold text-slate-200">{s.hora}</span>
                            <span className="text-slate-500"> · </span>
                            <span className="font-black text-slate-100">{fmt(s.feito)}</span>
                            <span className="text-slate-500"> cam · </span>
                            <span className="font-bold text-slate-400">{fmt(s.pecas)} pçs</span>
                            <span className="text-slate-500"> · saldo </span>
                            <span className={`font-black ${s.saldoHora >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                                {s.saldoHora >= 0 ? '+' : ''}{fmt(s.saldoHora)}
                            </span>
                            {s.consumiu > 0 && (
                                <span className={s.saldoApos >= 0 ? 'text-emerald-300/80' : 'text-rose-300/80'}>
                                    {s.saldoApos >= 0
                                        ? ` · ✓ usou ${fmt(s.consumiu)} da hora anterior`
                                        : ` · ✗ usou ${fmt(s.consumiu)} da hora anterior`}
                                </span>
                            )}
                        </p>
                    ))}
                </div>
            }
        </div>
    );
}