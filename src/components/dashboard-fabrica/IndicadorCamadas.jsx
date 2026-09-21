import React from 'react';
import { motion } from 'framer-motion';
import { META_CAMADAS_DIA } from '@/lib/calculosProducao';

const fmt = (n) => (n || 0).toLocaleString('pt-BR');

/**
 * Indicador de camadas da equipe: total de peças × nº de camadas do material,
 * com meta diária fixa de 10.000 camadas. Design destacado para TV.
 */
export default function IndicadorCamadas({ camadas, produzidas, destaque = false }) {
    if (!camadas) return null;

    const pct = (produzidas / META_CAMADAS_DIA) * 100;
    const completa = pct >= 100;
    const pctBarra = Math.min(pct, 100);

    // Paleta que acompanha o fundo slate do dashboard; âmbar padrão, verde ao completar
    const tema = completa
        ? {
            borda: 'border-emerald-400/40',
            fundo: 'from-slate-800/80 via-slate-900/60',
            glow: 'shadow-none',
            texto: 'text-emerald-300',
            barra: 'from-emerald-500 via-emerald-400 to-lime-400',
            faixa: 'bg-emerald-400 text-emerald-950'
        }
        : {
            borda: 'border-slate-700/80',
            fundo: 'from-slate-800/70 via-slate-900/60',
            glow: 'shadow-none',
            texto: 'text-amber-300',
            barra: 'from-amber-500 via-yellow-400 to-amber-300',
            faixa: 'bg-amber-400 text-amber-950'
        };

    const tamNum = destaque ? 'text-3xl' : 'text-2xl';
    const tamMeta = destaque ? 'text-base' : 'text-sm';
    const tamBarra = destaque ? 'h-3' : 'h-2.5';

    return (
        <div className={`relative mt-3 overflow-hidden rounded-2xl border bg-gradient-to-br to-slate-900/90 ${tema.borda} ${tema.fundo} ${tema.glow}`}>
            {/* Brilho pulsante de fundo */}
            <motion.div
                animate={{ opacity: completa ? [0.5, 0.15, 0.5] : [0.2, 0.35, 0.2] }}
                transition={{ repeat: Infinity, duration: 2.6, ease: 'easeInOut' }}
                className="pointer-events-none absolute inset-0 bg-white/5"
            />

            <div className={`relative flex ${destaque ? 'flex-col items-center text-center gap-0.5 p-2.5' : 'items-center justify-between gap-3 p-2.5'}`}>
                <div className={`flex items-center gap-2 ${destaque ? '' : 'shrink-0'}`}>
                    <div>
                        <p className={`font-black uppercase tracking-widest text-slate-400 leading-none ${destaque ? 'text-2xl' : 'text-xs'}`}>
                            Camadas ({camadas}C)
                        </p>
                        {!destaque && (
                            <p className="text-[10px] text-slate-500 font-semibold">
                                Meta {fmt(META_CAMADAS_DIA)}
                            </p>
                        )}
                    </div>
                </div>

                <div className="leading-none">
                    <span className={`font-black tabular-nums bg-gradient-to-r ${tema.barra} bg-clip-text text-transparent ${tamNum}`}>
                        {fmt(produzidas)}
                    </span>
                    <span className={`font-black text-slate-500 ${tamMeta}`}>
                        {' / '}{fmt(META_CAMADAS_DIA)}
                    </span>
                </div>

                {destaque && (
                    <p className={`text-xl font-bold uppercase tracking-widest ${tema.texto}`}>
                        Meta diária: {fmt(META_CAMADAS_DIA)} camadas
                    </p>
                )}
            </div>

            {/* Barra de progresso com brilho deslizante */}
            <div className={`relative mx-3 mb-2.5 overflow-hidden rounded-full bg-slate-800/90 ${tamBarra}`}>
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pctBarra}%` }}
                    transition={{ duration: 0.9, ease: 'easeOut' }}
                    className={`relative h-full rounded-full overflow-hidden bg-gradient-to-r ${tema.barra}`}
                >
                    <motion.div
                        animate={{ x: ['-100%', '260%'] }}
                        transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
                        className="absolute inset-y-0 w-1/3 bg-white/25 blur-sm"
                    />
                </motion.div>
                <span className={`absolute top-1/2 -translate-y-1/2 ${destaque ? 'right-2 text-xs' : 'right-2 text-[10px]'} font-black rounded-full px-1.5 py-0.5 ${tema.faixa}`}>
                    {completa ? '🎉 ' : ''}{Math.round(pct)}%
                </span>
            </div>
        </div>
    );
}