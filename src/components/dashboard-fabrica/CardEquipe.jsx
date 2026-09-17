import React from 'react';
import { motion } from 'framer-motion';
import { Crown } from 'lucide-react';
import MiniGraficoEquipe from '@/components/dashboard-fabrica/MiniGraficoEquipe';

const CORES_POSICAO = {
    1: { coroa: 'text-amber-400', brilho: 'drop-shadow-[0_0_14px_rgba(251,191,36,0.9)]', borda: 'border-amber-400/60', glow: 'shadow-[0_0_35px_rgba(251,191,36,0.25)]', fundo: 'from-amber-400/20' },
    2: { coroa: 'text-slate-200', brilho: 'drop-shadow-[0_0_12px_rgba(203,213,225,0.8)]', borda: 'border-slate-300/60', glow: 'shadow-[0_0_30px_rgba(203,213,225,0.2)]', fundo: 'from-slate-300/15' },
    3: { coroa: 'text-orange-500', brilho: 'drop-shadow-[0_0_12px_rgba(249,115,22,0.8)]', borda: 'border-orange-500/60', glow: 'shadow-[0_0_30px_rgba(249,115,22,0.2)]', fundo: 'from-orange-500/15' }
};

const fmt = (n, dec = 0) => (n || 0).toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });

// '9x1220x2440' → '[09MM] 2440x1220 - C+C (123)'
const formatarMaterial = (dimensao, qualidade, contrato) => {
    const partes = (dimensao || '').split('x');
    if (partes.length !== 3) return dimensao || '';
    const esp = Number(partes[0]);
    const espFmt = Number.isInteger(esp) ? String(esp).padStart(2, '0') : String(esp);
    const texto = `[${espFmt}MM] ${partes[2]}x${partes[1]}`;
    const qual = [qualidade, contrato && `(${contrato})`].filter(Boolean).join(' ');
    return qual ? `${texto} - ${qual}` : texto;
};

export default function CardEquipe({ equipe, dados, posicao, meta, variante = 'grid' }) {
    const podio = variante === 'podio';
    const cor = posicao <= 3 ? CORES_POSICAO[posicao] : null;
    const pct = meta > 0 ? (dados.pecas / meta) * 100 : null;
    const materialPrincipal = dados.materiais?.[0];
    const qtdMateriais = dados.materiais?.length || 0;
    const corBarra = pct >= 100 ? 'from-emerald-500 to-emerald-300' : pct >= 70 ? 'from-amber-500 to-amber-300' : 'from-rose-600 to-rose-400';

    return (
        <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            className={`relative rounded-2xl border bg-gradient-to-br to-slate-900/95 p-4 sm:p-5 ${
                cor ? `${cor.borda} ${cor.glow} ${cor.fundo}` : 'border-slate-700/70 from-slate-800/60'
            }`}
        >
            {/* Coroa dos 3 primeiros */}
            {cor && (
                <motion.div
                    animate={{ y: [0, -6, 0] }}
                    transition={{ repeat: Infinity, duration: 2.4, ease: 'easeInOut' }}
                    className={`absolute -top-5 ${podio ? 'left-1/2 -translate-x-1/2' : 'right-4'}`}
                >
                    <Crown className={`${podio ? 'w-10 h-10' : 'w-7 h-7'} ${cor.coroa} ${cor.brilho}`} fill="currentColor" />
                </motion.div>
            )}

            <div className={`flex ${podio ? 'flex-col items-center text-center pt-2' : 'items-start justify-between'}`}>
                <div className={podio ? 'flex flex-col items-center' : ''}>
                    <h3 className={`font-black tracking-wide bg-gradient-to-r from-sky-300 to-blue-500 bg-clip-text text-transparent ${podio ? 'text-3xl' : 'text-xl'}`}>
                        EQUIPE {equipe}
                    </h3>
                    {podio && (
                        <span className={`mt-1 rounded-full px-4 py-1 text-lg font-black uppercase tracking-wider ${
                            posicao === 1 ? 'bg-amber-400 text-amber-950' : posicao === 2 ? 'bg-slate-300 text-slate-900' : 'bg-orange-500 text-orange-950'
                        }`}>
                            {posicao === 1 ? '🥇 1º Lugar' : posicao === 2 ? '🥈 2º Lugar' : '🥉 3º Lugar'}
                        </span>
                    )}
                </div>
                {!podio && <span className="text-sm font-bold text-slate-500 shrink-0">#{posicao}</span>}
            </div>

            {materialPrincipal && (
                <p className={`text-white font-medium ${podio ? 'text-xl mt-2' : 'text-lg'}`}>
                    {formatarMaterial(materialPrincipal.dimensao, materialPrincipal.qualidade, materialPrincipal.contrato)}
                    {qtdMateriais > 1 && <span className="text-slate-500"> +{qtdMateriais - 1}</span>}
                </p>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-slate-900/70 p-2.5">
                    <p className="text-xs uppercase tracking-wider text-slate-500 font-bold">Peças</p>
                    <p className={`font-black text-sky-400 ${podio ? 'text-3xl' : 'text-2xl'}`}>{fmt(dados.pecas)}</p>
                </div>
                <div className="rounded-xl bg-slate-900/70 p-2.5">
                    <p className="text-xs uppercase tracking-wider text-slate-500 font-bold">M³</p>
                    <p className={`font-black text-emerald-400 ${podio ? 'text-3xl' : 'text-2xl'}`}>{fmt(dados.m3, 3)}</p>
                </div>
            </div>

            {pct !== null && (
                <div className="mt-3">
                    <div className="flex justify-between text-sm font-semibold text-slate-400">
                        <span>Meta: {fmt(dados.pecas)}/{fmt(meta)}</span>
                        <span className={pct >= 100 ? 'text-emerald-400' : pct >= 70 ? 'text-amber-400' : 'text-rose-400'}>
                            {pct >= 100 ? '🎉 ' : ''}{Math.round(pct)}%
                        </span>
                    </div>
                    <div className={`mt-1 rounded-full bg-slate-800 overflow-hidden ${podio ? 'h-3' : 'h-2'}`}>
                        <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(pct, 100)}%` }}
                            transition={{ duration: 0.8 }}
                            className={`h-full rounded-full bg-gradient-to-r ${corBarra}`}
                        />
                    </div>
                </div>
            )}

            {/* Média, previsão e mini gráfico de constância */}
            {dados.media > 0 && (
                <>
                    <div className="my-3 border-t border-slate-700/70" />
                    <div className={`flex items-end justify-between gap-2 ${podio ? 'flex-col sm:flex-row' : ''}`}>
                        <div className={`font-semibold text-slate-400 leading-relaxed ${podio ? 'text-xl' : 'text-lg'}`}>
                            <p>
                                Média:{' '}
                                <span className="text-amber-400 font-black">{fmt(dados.media, 1)}/h</span>
                            </p>
                            <p className="mt-0.5">
                                Previsão:{' '}
                                <span className="text-amber-400 font-black">{fmt(dados.previsao)}</span>
                                <span className="font-normal text-slate-500"> peças</span>
                            </p>
                        </div>
                        <MiniGraficoEquipe id={`eq-${equipe}`} serie={dados.serie} />
                    </div>
                </>
            )}
        </motion.div>
    );
}