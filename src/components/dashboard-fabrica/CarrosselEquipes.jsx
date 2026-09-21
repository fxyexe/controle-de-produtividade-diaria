import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import CardEquipe from '@/components/dashboard-fabrica/CardEquipe';

// Tempo que cada tela fica no ar antes de passar para a próxima
const INTERVALO_MS = 10000;
// O resumo do dia (pódio) fica mais tempo no ar
const INTERVALO_RESUMO_MS = 15000;

// Mostra uma equipe por vez, em looping, pulando automaticamente as equipes
// sem lançamentos — e SEMPRE por último exibe o resumo do dia (totais + top 3)
// antes de recomeçar o ciclo. A lista já vem ordenada por número da equipe.
export default function CarrosselEquipes({ equipes, slideFinal }) {
  const [indice, setIndice] = useState(0);
  const temResumo = Boolean(slideFinal);
  const total = equipes.length + (temResumo ? 1 : 0);

  // Se a lista mudar (alguma equipe entrou ou saiu), mantém um índice válido
  useEffect(() => {
    setIndice((i) => total > 0 ? i % total : 0);
  }, [total]);

  // Avança para a próxima tela: equipes ficam 10s, o resumo do dia (pódio) 15s
  useEffect(() => {
    if (total <= 1) return;
    const ehResumoAtual = temResumo && indice === equipes.length;
    const t = setTimeout(() => {
      setIndice((i) => (i + 1) % total);
    }, ehResumoAtual ? INTERVALO_RESUMO_MS : INTERVALO_MS);
    return () => clearTimeout(t);
  }, [indice, total, temResumo, equipes.length]);

  if (!equipes || equipes.length === 0) return null;

  const idx = Math.min(indice, total - 1);
  const ehResumo = temResumo && idx === equipes.length;
  const atual = equipes[Math.min(idx, equipes.length - 1)];

  return (
    <div className="flex flex-col items-center rounded-[10px]">
      <div className="w-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={ehResumo ? 'resumo-do-dia' : `equipe-${atual.eq}`}
            initial={{ opacity: 0, x: 80 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -80 }}
            transition={{ duration: 0.4, ease: 'easeInOut' }}
          >
            {ehResumo ? slideFinal : (
              <CardEquipe
                equipe={atual.eq}
                dados={atual}
                meta={atual.meta}
                posicao={atual.posicao}
                variante="carrossel"
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Indicador de posição do looping + pontos de navegação */}
      <div className="mt-5 flex items-center gap-4">
        <span className="text-sm font-bold text-slate-400 uppercase tracking-widest tabular-nums">
          {ehResumo ? '🏆 Resumo do dia' : `Equipe ${idx + 1} de ${equipes.length}`}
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
          {temResumo && (
            <button
              onClick={() => setIndice(equipes.length)}
              aria-label="Ver resumo do dia"
              className="p-1.5"
              style={{ minWidth: 'unset', minHeight: 'unset' }}
            >
              <span
                className={`block rounded-full transition-all duration-300 ${
                  ehResumo ? 'w-7 h-2.5 bg-amber-400' : 'w-2.5 h-2.5 bg-slate-700 hover:bg-slate-500'
                }`}
              />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}