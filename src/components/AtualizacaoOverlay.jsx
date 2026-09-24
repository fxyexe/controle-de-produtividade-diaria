import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import LogoLintraxAnimado from '@/components/LogoLintraxAnimado';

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
        // Failsafe: se a flag "atualizando" está presa no banco (ex.: o
        // publicador fechou a aba antes de concluir), o registro fica sem
        // atualização recente — ignora em vez de travar todos na tela.
        const atualizado = configs[0].updated_date ? new Date(configs[0].updated_date).getTime() : 0;
        const stale = Date.now() - atualizado > 60 * 1000;
        if (!stale) {
          setVersao(configs[0].versao || '1.0');
          setAtualizando(true);
          wasAtualizando.current = true;
        }
      }
    });

    return () => unsubscribe();
  }, []);

  // Failsafe: se a atualização não terminar em 90s (evento de fim nunca chegou),
  // recarrega a página de qualquer forma — o usuário recebe a versão nova e sai
  // da tela de "Instalando atualização".
  useEffect(() => {
    if (!atualizando) return;
    const timer = setTimeout(() => window.location.reload(), 90 * 1000);
    return () => clearTimeout(timer);
  }, [atualizando]);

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
    <div
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center text-white"
      style={{
        backgroundImage: 'url(https://media.base44.com/images/public/6932e02052a59cfe50d4ca00/a849b61f6_image.png)',
        backgroundSize: '100% 100%',
        backgroundPosition: 'center',
      }}
    >
      <div className="flex flex-col items-center gap-6 max-w-md w-full px-8">
        {/* Logo LINTRAXPROD (imagem oficial) */}
        <LogoLintraxAnimado />

        {/* Versão */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/20 border border-blue-500/40 rounded-full text-blue-300 text-sm font-mono mb-4">
            Versão {versao}
          </div>
          <h1 className="text-2xl font-bold text-white">Instalando nova atualização</h1>
          <p className="text-slate-400 mt-2 text-sm">Por favor, aguarde. O sistema será recarregado em instantes.</p>
          <p className="text-green-300 mt-3 text-sm font-medium bg-green-500/10 border border-green-500/30 rounded-lg px-4 py-2 text-center">Fique calmo, as informações que estão sendo preenchidas não serão perdidas.</p>
        </div>

        {/* Barra de progresso abaixo do logo */}
        <div className="w-full">
          <div className="flex justify-between text-xs text-slate-400 mb-2">
            <span>Entrando...</span>
            <span>{Math.round(progresso)}%</span>
          </div>
          <div className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 rounded-full transition-all duration-300"
              style={{ width: `${progresso}%` }}
            />
          </div>
        </div>

        {/* Copyright */}
        <div className="text-center">
          <p className="text-[11px] text-[#8288a3] leading-relaxed">
            Copyright © 2026 LintraxProd, RLM.<br />
            a trademark of LintraxProd, RLM.
          </p>
        </div>
      </div>
    </div>
  );
}