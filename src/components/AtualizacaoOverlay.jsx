import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';

export default function AtualizacaoOverlay() {
  const [atualizando, setAtualizando] = useState(false);
  const [versao, setVersao] = useState('');
  const [progresso, setProgresso] = useState(0);
  const wasAtualizando = useRef(false);

  useEffect(() => {
    // Subscribe to real-time changes on ConfigSistema
    const unsubscribe = base44.entities.ConfigSistema.subscribe((event) => {
      const data = event.data;
      if (data?.atualizando) {
        setVersao(data.versao || '1.0');
        setAtualizando(true);
        setProgresso(0);
        wasAtualizando.current = true;
      } else {
        // When update finishes, reload ALL devices automatically
        if (wasAtualizando.current) {
          setProgresso(100);
          setTimeout(() => window.location.reload(), 800);
        }
        setAtualizando(false);
        wasAtualizando.current = false;
      }
    });

    // Also fetch current state on mount
    base44.entities.ConfigSistema.list().then((configs) => {
      if (configs.length > 0 && configs[0].atualizando) {
        setVersao(configs[0].versao || '1.0');
        setAtualizando(true);
        wasAtualizando.current = true;
      }
    });

    return () => unsubscribe();
  }, []);

  // Animate progress bar while updating
  useEffect(() => {
    if (!atualizando) return;
    setProgresso(0);
    const interval = setInterval(() => {
      setProgresso(prev => {
        if (prev >= 95) { clearInterval(interval); return 95; }
        return prev + Math.random() * 8;
      });
    }, 200);
    return () => clearInterval(interval);
  }, [atualizando]);

  if (!atualizando) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-slate-900 text-white">
      <div className="flex flex-col items-center gap-8 max-w-md w-full px-8">
        {/* Logo LINTRAX */}
        <div className="bg-white rounded-xl px-6 py-4 shadow-2xl">
          <img
            src="https://media.base44.com/images/public/6932e02052a59cfe50d4ca00/3e79133bd_lintrax2.jpg"
            alt="LINTRAX ERP"
            className="h-20 w-auto object-contain"
          />
        </div>

        {/* Versão */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/20 border border-blue-500/40 rounded-full text-blue-300 text-sm font-mono mb-4">
            Versão {versao}
          </div>
          <h1 className="text-2xl font-bold text-white">Instalando nova atualização</h1>
          <p className="text-slate-400 mt-2 text-sm">Por favor, aguarde. O sistema será recarregado em instantes.</p>
          <p className="text-green-300 mt-3 text-sm font-medium bg-green-500/10 border border-green-500/30 rounded-lg px-4 py-2 text-center">Fique calmo, as informações que estão sendo preenchidas não serão perdidas.</p>
        </div>

        {/* Barra de progresso */}
        <div className="w-full">
          <div className="flex justify-between text-xs text-slate-400 mb-2">
            <span>Atualizando...</span>
            <span>{Math.round(progresso)}%</span>
          </div>
          <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 rounded-full transition-all duration-300"
              style={{ width: `${progresso}%` }}
            />
          </div>
        </div>

        {/* Dots animados */}
        <div className="flex gap-2">
          {[0, 1, 2].map(i => (
            <div
              key={i}
              className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"
              style={{ animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}