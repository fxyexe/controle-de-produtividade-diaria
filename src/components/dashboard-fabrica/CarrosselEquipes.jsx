import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import CardEquipe from '@/components/dashboard-fabrica/CardEquipe';

// Tempo que cada equipe fica em tela antes de passar para a próxima
const INTERVALO_MS = 10000;

// Mostra uma equipe por vez, em looping, pulando automaticamente as equipes
// sem lançamentos — a lista já vem ordenada por número da equipe.
export default function CarrosselEquipes({ equipes }) {
    const [indice, setIndice] = useState(0);

    // Se a lista de equipes mudar (alguma entrou ou saiu), mantém um índice válido
    useEffect(() => {
        setIndice(i => equipes.length > 0 ? i % equipes.length : 0);
    }, [equipes.length]);

    // Avança para a próxima equipe a cada 10 segundos
    useEffect(() => {
        if (equipes.length <= 1) return;
        const t = setInterval(() => {
            setIndice(i => (i + 1) % equipes.length);
        }, INTERVALO_MS);
        return () => clearInterval(t);
    }, [equipes.length]);

    if (!equipes || equipes.length === 0) return null;

    const idx = Math.min(indice, equipes.length - 1);
    const atual = equipes[idx];

    return (
        <div className="flex flex-col items-center">
            <div className="w-full max-w-4xl">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={atual.eq}
                        initial={{ opacity: 0, x: 80 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -80 }}
                        transition={{ duration: 0.4, ease: 'easeInOut' }}
                    >
                        <CardEquipe
                            equipe={atual.eq}
                            dados={atual}
                            meta={atual.meta}
                            posicao={atual.posicao}
                            variante="carrossel"
                        />
                    </motion.div>
                </AnimatePresence>
            </div>

            {/* Indicador de posição do looping + pontos de navegação */}
            <div className="mt-5 flex items-center gap-4">
                <span className="text-base font-bold text-slate-400 uppercase tracking-widest tabular-nums">
                    Equipe {idx + 1} de {equipes.length}
                </span>
                <div className="flex items-center gap-1.5">
                    {equipes.map((e, i) => (
                        <button
                            key={e.eq}
                            onClick={() => setIndice(i)}
                            aria-label={`Ver equipe ${e.eq}`}
                            className="p-1.5"
                            style={{ minWidth: 'unset', minHeight: 'unset' }}
                        >
                            <span
                                className={`block rounded-full transition-all duration-300 ${
                                    i === idx ? 'w-7 h-2.5 bg-sky-400' : 'w-2.5 h-2.5 bg-slate-700 hover:bg-slate-500'
                                }`}
                            />
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}