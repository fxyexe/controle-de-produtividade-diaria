import React from 'react';
import { motion } from 'framer-motion';
import { Flame, PartyPopper } from 'lucide-react';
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
    const quente = pct >= 70 && !completa;
    const pctBarra = Math.min(pct, 100);

    // Paleta por situação: completa = verde, quente = laranja fervendo, fria = vermelho
    const tema = completa
        ? {
            borda: 'border-emerald-400/60',
            fundo: 'from-emerald-500/25 via-emerald-500/10',
            glow: 'shadow-[0_0_40px_rgba(16,185,129,0.35)]',
            texto: 'text-emerald-300',
            barra: 'from-emerald-400 via-emerald-300 to-lime-300',
            faixa: 'bg-emerald-400 text-emerald-950'
        }
        : quente
            ? {
                borda: 'border-orange-500/60',
                fundo: 'from-orange-500/25 via-amber-500/10',
                glow: 'shadow-[0_0_40px_rgba(249,115,22,0.35)]',
                texto: 'text-orange-300',
                barra: 'from-orange-600 via-amber-400 to-yellow-300',
                faixa: 'bg-orange-500 text-orange-950'
            }
            : {
                borda: 'border-rose-500/50',
                fundo: 'from-rose-600/20 via-slate-900/40',
                glow: 'shadow-[0_0_30px_rgba(225,29,72,0.25)]',
                texto: 'text-rose-300',
                barra: 'from-rose-600 via-rose-400 to-orange-300',
                faixa: 'bg-rose-500 text-rose-950'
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
                    <motion.span
                        animate={quente || completa ? { scale: [1, 1.25, 1] } : {}}
                        transition={{ repeat: Infinity, duration: 1.4 }}
                        className={tema.texto}
                    >
                        {completa ? <PartyPopper className={destaque ? 'w-5 h-5' : 'w-4 h-4'} /> : <Flame className={destaque ? 'w-5 h-5' : 'w-4 h-4'} />}
                    </motion.span>
                    <div>
                        <p className={`font-black uppercase tracking-widest text-slate-400 leading-none ${destaque ? 'text-sm' : 'text-xs'}`}>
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
                    <p className={`text-xs font-bold uppercase tracking-widest ${tema.texto}`}>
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