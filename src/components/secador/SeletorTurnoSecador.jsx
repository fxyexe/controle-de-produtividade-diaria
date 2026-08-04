import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, ChevronRight, X } from 'lucide-react';

const TURNOS = [
  { letra: 'A', label: 'Turno A', sub: '00:00 - 06:00', inicio: 0 },
  { letra: 'B', label: 'Turno B', sub: '06:00 - 12:00', inicio: 6 },
  { letra: 'C', label: 'Turno C', sub: '12:00 - 18:00', inicio: 12 },
  { letra: 'D', label: 'Turno D', sub: '18:00 - 00:00', inicio: 18 },
  { letra: 'E', label: 'Turno E', sub: 'Folgas', folga: true },
];

export function turnoPorHora(date = new Date()) {
  const h = date.getHours();
  if (h >= 0 && h < 6) return 'A';
  if (h >= 6 && h < 12) return 'B';
  if (h >= 12 && h < 18) return 'C';
  return 'D';
}

export default function SeletorTurnoSecador({ secadorNome, onConfirmar }) {
  const [etapa, setEtapa] = useState('confirmar'); // confirmar | escolher | sucesso
  const [detectado, setDetectado] = useState(() => turnoPorHora());
  const [selecionado, setSelecionado] = useState(null);
  const [origem, setOrigem] = useState('confirmar');
  const [relogio, setRelogio] = useState(() => new Date());

  useEffect(() => {
    setDetectado(turnoPorHora());
    const t = setInterval(() => {
      const agora = new Date();
      setRelogio(agora);
      setDetectado(turnoPorHora(agora));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const turnoDetectadoObj = TURNOS.find(t => t.letra === detectado);

  const confirmarSim = () => {
    setSelecionado(detectado);
    setOrigem('confirmar');
    setEtapa('confirmar_horario');
  };

  const escolher = (letra) => {
    setSelecionado(letra);
    setOrigem('escolher');
    setEtapa('confirmar_horario');
  };

  const confirmarHorario = () => {
    setEtapa('sucesso');
    setTimeout(() => onConfirmar(selecionado), 1900);
  };

  const horaStr = relogio.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-8" style={{ background: '#3b70e4' }}>
      <AnimatePresence mode="wait">
        {/* ETAPA 1: Confirmar turno detectado */}
        {etapa === 'confirmar' && (
          <motion.div
            key="confirmar"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-md"
          >
            <div className="text-center mb-6">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/15 mb-4"
              >
                <span className="text-white text-3xl">🌬️</span>
              </motion.div>
              <h1 className="text-white text-2xl font-bold tracking-wide">{secadorNome}</h1>
              <p className="text-white/70 text-sm mt-1">Confirme seu turno de trabalho</p>
              <div className="mt-3 inline-block bg-white/10 rounded-full px-4 py-1.5">
                <span className="text-white/90 text-sm font-mono">🕐 {horaStr}</span>
              </div>
            </div>

            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="bg-white/15 backdrop-blur-sm rounded-2xl p-5 mb-5"
            >
              <p className="text-white/80 text-xs text-center font-semibold uppercase tracking-wider mb-3">Turno Detectado</p>
              <div className="rounded-xl p-4" style={{ background: '#6c8fe7' }}>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: '#8da9ee' }}>
                    <span className="text-white text-2xl font-bold">{turnoDetectadoObj.letra}</span>
                  </div>
                  <div>
                    <div className="text-white text-xl font-bold">{turnoDetectadoObj.label}</div>
                    <div className="text-white/90 text-sm">{turnoDetectadoObj.sub}</div>
                  </div>
                </div>
              </div>
              <p className="text-white/80 text-sm text-center mt-4 font-medium">Você é deste turno?</p>
            </motion.div>

            <div className="grid grid-cols-2 gap-3">
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={confirmarSim}
                className="flex items-center justify-center gap-2 py-4 rounded-xl text-white font-bold text-base transition-all"
                style={{ background: '#1e7e34' }}
              >
                <Check className="w-5 h-5" /> Sim
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={() => setEtapa('escolher')}
                className="flex items-center justify-center gap-2 py-4 rounded-xl text-white font-bold text-base bg-white/20 hover:bg-white/30 transition-all"
              >
                <X className="w-5 h-5" /> Não
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* ETAPA 2: Escolher turno manualmente */}
        {etapa === 'escolher' && (
          <motion.div
            key="escolher"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-md"
          >
            <div className="text-center mb-6">
              <h1 className="text-white text-2xl font-bold">Selecione seu turno</h1>
              <p className="text-white/70 text-sm mt-1">Escolha o turno correto para continuar</p>
              <div className="mt-3 inline-block bg-white/10 rounded-full px-4 py-1.5">
                <span className="text-white/90 text-sm font-mono">🕐 {horaStr}</span>
              </div>
            </div>

            <div className="space-y-3">
              {TURNOS.map((t, i) => (
                <motion.button
                  key={t.letra}
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.07, duration: 0.3, ease: 'easeOut' }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => escolher(t.letra)}
                  className="w-full flex items-center justify-between px-4 py-4 rounded-xl transition-all"
                  style={{ background: '#6c8fe7' }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ background: '#8da9ee' }}>
                      <span className="text-white text-xl font-bold">{t.letra}</span>
                    </div>
                    <div className="text-left">
                      <div className="text-white font-bold text-base tracking-wide">{t.label}</div>
                      <div className={`text-sm font-normal mt-0.5 ${t.folga ? 'text-yellow-300' : 'text-white/90'}`}>{t.sub}</div>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-white/80" />
                </motion.button>
              ))}
            </div>

            <button
              onClick={() => setEtapa('confirmar')}
              className="w-full mt-5 text-white/70 hover:text-white text-sm font-medium transition-colors"
            >
              ← Voltar
            </button>
          </motion.div>
        )}

        {/* ETAPA 2.5: Confirmar horários do turno selecionado */}
        {etapa === 'confirmar_horario' && (() => {
          const t = TURNOS.find(x => x.letra === selecionado);
          const [inicio, fim] = (t?.sub || '').split(' - ');
          return (
            <motion.div
              key="confirmar_horario"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full max-w-md"
            >
              <div className="text-center mb-6">
                <h1 className="text-white text-2xl font-bold">Confirme o horário</h1>
                <p className="text-white/70 text-sm mt-1">Verifique o período do seu turno</p>
              </div>

              <motion.div
                initial={{ scale: 0.96, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="bg-white/15 backdrop-blur-sm rounded-2xl p-5 mb-5"
              >
                <div className="flex items-center justify-center gap-3 mb-5">
                  <div className="w-14 h-14 rounded-xl flex items-center justify-center" style={{ background: '#8da9ee' }}>
                    <span className="text-white text-3xl font-bold">{t?.letra}</span>
                  </div>
                  <div className="text-left">
                    <div className="text-white text-xl font-bold">{t?.label}</div>
                    {!t?.folga && <div className="text-white/90 text-sm">{t?.sub}</div>}
                  </div>
                </div>

                {!t?.folga ? (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl p-4 text-center" style={{ background: '#6c8fe7' }}>
                      <p className="text-white/70 text-xs font-semibold uppercase tracking-wider mb-1">Início</p>
                      <p className="text-white text-2xl font-bold font-mono">{inicio}</p>
                    </div>
                    <div className="rounded-xl p-4 text-center" style={{ background: '#6c8fe7' }}>
                      <p className="text-white/70 text-xs font-semibold uppercase tracking-wider mb-1">Término</p>
                      <p className="text-white text-2xl font-bold font-mono">{fim}</p>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl p-4 text-center" style={{ background: '#6c8fe7' }}>
                    <p className="text-yellow-300 text-lg font-bold">🌴 Folga</p>
                    <p className="text-white/80 text-sm mt-1">Sem horário de trabalho</p>
                  </div>
                )}
              </motion.div>

              <div className="grid grid-cols-2 gap-3">
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setEtapa(origem)}
                  className="flex items-center justify-center gap-2 py-4 rounded-xl text-white font-bold text-base bg-white/20 hover:bg-white/30 transition-all"
                >
                  <X className="w-5 h-5" /> Voltar
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  onClick={confirmarHorario}
                  className="flex items-center justify-center gap-2 py-4 rounded-xl text-white font-bold text-base transition-all"
                  style={{ background: '#1e7e34' }}
                >
                  <Check className="w-5 h-5" /> Confirmar
                </motion.button>
              </div>
            </motion.div>
          );
        })()}

        {/* ETAPA 3: Sucesso - Bom trabalho! */}
        {etapa === 'sucesso' && (
          <motion.div
            key="sucesso"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md text-center"
          >
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15 }}
              className="inline-flex items-center justify-center w-28 h-28 rounded-full mb-6"
              style={{ background: '#1e7e34' }}
            >
              <Check className="w-16 h-16 text-white" strokeWidth={3} />
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-white text-4xl font-bold mb-2"
            >
              Bom trabalho!
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="text-white/80 text-base"
            >
              {(() => {
                const t = TURNOS.find(x => x.letra === selecionado);
                return t ? `${t.label} — ${t.sub}` : '';
              })()}
            </motion.p>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '100%' }}
              transition={{ duration: 1.6, ease: 'easeInOut' }}
              className="h-1 bg-white/30 rounded-full mt-6 mx-auto max-w-xs"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}