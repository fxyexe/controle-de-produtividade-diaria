import React from 'react';
import { motion } from 'framer-motion';
import { Crown } from 'lucide-react';
import MiniGraficoEquipe from '@/components/dashboard-fabrica/MiniGraficoEquipe';
import { META_CAMADAS_DIA } from '@/lib/calculosProducao';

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
    const carrossel = variante === 'carrossel';
    const destaque = podio || carrossel;
    const cor = posicao <= 3 ? CORES_POSICAO[posicao] : null;
    const pct = meta > 0 ? (dados.pecas / meta) * 100 : null;
    const materialPrincipal = dados.materiais?.[0];
    const qtdMateriais = dados.materiais?.length || 0;
    const corBarra = pct >= 100 ? 'from-emerald-500 to-emerald-300' : pct >= 70 ? 'from-amber-500 to-amber-300' : 'from-rose-600 to-rose-400';

    // Camadas configuradas na equipe (3/5/7/9/11/13) e conversão peças × camadas
    const camadas = Number(dados.camadas) || 0;
    const camadasProduzidas = dados.camadasProduzidas || 0;
    const temCamadas = camadas > 0;
    const pctCamadas = temCamadas ? (camadasProduzidas / META_CAMADAS_DIA) * 100 : null;
    const corBarraCamadas = temCamadas
        ? (pctCamadas >= 100 ? 'from-emerald-500 to-emerald-300' : pctCamadas >= 70 ? 'from-amber-500 to-amber-300' : 'from-rose-600 to-rose-400')
        : '';

    const tamTitulo = carrossel ? 'text-5xl' : podio ? 'text-3xl' : 'text-xl';
    const tamStat = carrossel ? 'text-4xl' : podio ? 'text-3xl' : 'text-2xl';
    const tamMaterial = carrossel ? 'text-3xl mt-3' : podio ? 'text-xl mt-2' : 'text-lg';
    const tamMudanca = carrossel ? 'text-2xl mt-2' : podio ? 'text-base mt-1' : 'text-sm mt-1';
    const tamInfo = carrossel ? 'text-2xl' : podio ? 'text-xl' : 'text-lg';

    return (
        <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            className={`relative rounded-2xl border bg-gradient-to-br to-slate-900/95 ${
                carrossel ? 'p-6 sm:p-10' : 'p-4 sm:p-5'
            } ${
                cor ? `${cor.borda} ${cor.glow} ${cor.fundo}` : 'border-slate-700/70 from-slate-800/60'
            }`}
        >
            {/* Coroa dos 3 primeiros */}
            {cor && (
                <motion.div
                    animate={{ y: [0, -6, 0] }}
                    transition={{ repeat: Infinity, duration: 2.4, ease: 'easeInOut' }}
                    className={`absolute -top-5 ${destaque ? 'left-1/2 -translate-x-1/2' : 'right-4'}`}
                >
                    <Crown className={`${carrossel ? 'w-12 h-12' : podio ? 'w-10 h-10' : 'w-7 h-7'} ${cor.coroa} ${cor.brilho}`} fill="currentColor" />
                </motion.div>
            )}

            <div className={`flex ${destaque ? 'flex-col items-center text-center pt-2' : 'items-start justify-between'}`}>
                <div className={destaque ? 'flex flex-col items-center' : ''}>
                    <h3 className={`font-black tracking-wide bg-gradient-to-r from-sky-300 to-blue-500 bg-clip-text text-transparent ${tamTitulo}`}>
                        EQUIPE {equipe}
                    </h3>
                    {destaque && (
                        posicao <= 3 ? (
                            <span className={`mt-1 rounded-full px-4 py-1 text-lg font-black uppercase tracking-wider ${
                                posicao === 1 ? 'bg-amber-400 text-amber-950' : posicao === 2 ? 'bg-slate-300 text-slate-900' : 'bg-orange-500 text-orange-950'
                            }`}>
                                {posicao === 1 ? '🥇 1º Lugar' : posicao === 2 ? '🥈 2º Lugar' : '🥉 3º Lugar'}
                            </span>
                        ) : (
                            <span className="mt-1 rounded-full px-4 py-1 text-lg font-black uppercase tracking-wider bg-slate-800 text-slate-300">
                                #{posicao} no ranking
                            </span>
                        )
                    )}
                </div>
                {!destaque && <span className="text-sm font-bold text-slate-500 shrink-0">#{posicao}</span>}
            </div>

            {materialPrincipal && (
                <p className={`text-white font-medium ${tamMaterial}`}>
                    {formatarMaterial(materialPrincipal.dimensao, materialPrincipal.qualidade, materialPrincipal.contrato)}
                    {qtdMateriais > 1 && <span className="text-slate-500"> +{qtdMateriais - 1}</span>}
                </p>
            )}

            {/* Alterações de material no decorrer do dia (hora + material novo) */}
            {(dados.mudancas || []).map((m, i) => (
                <p key={`mud-${i}`} className={`font-medium ${tamMudanca}`}>
                    <span className="text-slate-500">↪ {m.hora}</span>{' '}
                    <span className="text-sky-300">
                        {formatarMaterial(m.dimensao, m.qualidade, m.contrato)}
                    </span>
                </p>
            ))}

            <div className={`mt-3 grid ${temCamadas ? 'grid-cols-3' : 'grid-cols-2'} gap-2`}>
                <div className="rounded-xl bg-slate-900/70 p-2.5">
                    <p className="text-xs uppercase tracking-wider text-slate-500 font-bold">Peças</p>
                    <p className={`font-black text-sky-400 ${tamStat}`}>{fmt(dados.pecas)}</p>
                </div>
                <div className="rounded-xl bg-slate-900/70 p-2.5">
                    <p className="text-xs uppercase tracking-wider text-slate-500 font-bold">M³</p>
                    <p className={`font-black text-emerald-400 ${tamStat}`}>{fmt(dados.m3, 3)}</p>
                </div>
                {temCamadas && (
                    <div className="rounded-xl bg-slate-900/70 p-2.5">
                        <p className="text-xs uppercase tracking-wider text-slate-500 font-bold">Camadas ({camadas}C)</p>
                        <p className={`font-black text-orange-400 ${tamStat}`}>{fmt(camadasProduzidas)}</p>
                    </div>
                )}
            </div>

            {pct !== null && (
                <div className="mt-3">
                    <div className={`flex justify-between font-semibold text-slate-400 ${destaque ? 'text-base' : 'text-sm'}`}>
                        <span>Meta peças: {fmt(dados.pecas)}/{fmt(meta)}</span>
                        <span className={pct >= 100 ? 'text-emerald-400' : pct >= 70 ? 'text-amber-400' : 'text-rose-400'}>
                            {pct >= 100 ? '🎉 ' : ''}{Math.round(pct)}%
                        </span>
                    </div>
                    <div className={`mt-1 rounded-full bg-slate-800 overflow-hidden ${destaque ? 'h-3' : 'h-2'}`}>
                        <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(pct, 100)}%` }}
                            transition={{ duration: 0.8 }}
                            className={`h-full rounded-full bg-gradient-to-r ${corBarra}`}
                        />
                    </div>
                </div>
            )}

            {/* Progresso de camadas — meta diária fixa de 10.000 */}
            {temCamadas && (
                <div className="mt-3">
                    <div className={`flex justify-between font-semibold text-slate-400 ${destaque ? 'text-base' : 'text-sm'}`}>
                        <span>Meta camadas: {fmt(camadasProduzidas)}/{fmt(META_CAMADAS_DIA)}</span>
                        <span className={pctCamadas >= 100 ? 'text-emerald-400' : pctCamadas >= 70 ? 'text-amber-400' : 'text-rose-400'}>
                            {pctCamadas >= 100 ? '🎉 ' : ''}{Math.round(pctCamadas)}%
                        </span>
                    </div>
                    <div className={`mt-1 rounded-full bg-slate-800 overflow-hidden ${destaque ? 'h-3' : 'h-2'}`}>
                        <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(pctCamadas, 100)}%` }}
                            transition={{ duration: 0.8 }}
                            className={`h-full rounded-full bg-gradient-to-r ${corBarraCamadas}`}
                        />
                    </div>
                </div>
            )}

            {/* Média (peças e m³), previsão e mini gráfico de constância */}
            {dados.media > 0 && (
                <>
                    <div className="my-3 border-t border-slate-700/70" />
                    <div className={`font-semibold text-slate-400 leading-relaxed ${tamInfo} ${destaque ? 'text-center' : ''}`}>
                        <p>
                            Média:{' '}
                            <span className="text-amber-400 font-black">{fmt(dados.media, 1)} pçs/h</span>
                        </p>
                        <p className="mt-0.5">
                            Média m³:{' '}
                            <span className="text-emerald-400 font-black">{fmt(dados.mediaM3, 0)} m³/h</span>
                        </p>
                        <p className="mt-0.5">
                            Previsão:{' '}
                            <span className="text-amber-400 font-black">{fmt(dados.previsao)}</span>
                            <span className="font-normal text-slate-500"> peças • </span>
                            <span className="text-emerald-400 font-black">{fmt(dados.previsaoM3, 1)}</span>
                            <span className="font-normal text-slate-500"> m³</span>
                            {temCamadas && (
                                <>
                                    {' '}
                                    <span className="text-orange-400 font-black">({fmt(dados.previsao * camadas)}</span>
                                    <span className="font-normal text-slate-500"> camadas)</span>
                                </>
                            )}
                        </p>
                    </div>
                    {/* Gráfico na parte de baixo, centralizado */}
                    <div className="mt-2 flex justify-center">
                        <MiniGraficoEquipe id={`eq-${equipe}`} serie={dados.serie} width={carrossel ? 420 : 140} height={carrossel ? 80 : 48} />
                    </div>
                </>
            )}
        </motion.div>
    );
}