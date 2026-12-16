import React from 'react';
import LogoLintraxAnimado from '@/components/LogoLintraxAnimado';

/**
 * Tela exibida durante a publicação de uma nova atualização
 * (fundo na mesma cor do GIF da logo, barra de progresso e aviso de carregamento).
 */
export default function TelaPublicacao({ progresso = 0 }) {
  return (
    <div
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center"
      style={{ backgroundColor: '#000a1c' }}
    >
      <div className="flex flex-col items-center w-full px-8">
        <LogoLintraxAnimado className="max-w-xs" />

        <div className="w-[300px] max-w-full mt-10 h-1.5 rounded-full overflow-hidden bg-white/10">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${Math.min(progresso, 100)}%`, backgroundColor: '#2f6fed' }}
          />
        </div>

        <p className="mt-6 text-[11px] font-semibold tracking-[0.25em] text-[#7c8aa5]">
          CARREGANDO SISTEMA...
        </p>
      </div>
    </div>
  );
}