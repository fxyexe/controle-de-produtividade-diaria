import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import TelaPublicacao from '@/components/TelaPublicacao';

export default function AtualizacaoOverlay() {
  const [atualizando, setAtualizando] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const wasAtualizando = useRef(false);

  useEffect(() => {
    // Subscribe to real-time changes on ConfigSistema
    const unsubscribe = base44.entities.ConfigSistema.subscribe((event) => {
      const data = event.data;
      if (data?.atualizando) {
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

  return <TelaPublicacao progresso={progresso} />;
}