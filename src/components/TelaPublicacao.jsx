import React from 'react';
import LogoLintraxAnimado from '@/components/LogoLintraxAnimado';

/**
 * Tela exibida durante a publicação de uma nova atualização
 * (fundo na mesma cor do GIF da logo, barra de progresso e aviso de carregamento).
 */
const FUNDO_URL = 'https://base44.app/api/apps/6932e02052a59cfe50d4ca00/files/mp/public/6932e02052a59cfe50d4ca00/e4ba0ac0b407a37fac0d4535d4e0306c_fundo-carregamento.png';

export default function TelaPublicacao({ progresso = 0 }) {
  return (
    <div
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center"
      style={{
        backgroundColor: '#000a1c',
        backgroundImage: `url(${FUNDO_URL})`,
        backgroundSize: '100% 100%',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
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