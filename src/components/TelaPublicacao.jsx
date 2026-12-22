import React from 'react';

/**
 * Tela exibida durante a publicação de uma nova atualização:
 * imagem LINTRAX ao fundo e linha de carregamento (0% → 100%) no rodapé.
 */
const IMAGEM_URL = 'https://base44.app/api/apps/6932e02052a59cfe50d4ca00/files/mp/public/6932e02052a59cfe50d4ca00/a8f2b45bb3ed081bb8f8e54a18c85e09_lintrax-carregamento-2.png';

export default function TelaPublicacao({ progresso = 0 }) {
  const pct = Math.max(0, Math.min(100, Math.round(progresso)));

  return (
    <div
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-end"
      style={{
        backgroundColor: '#0c0529',
        backgroundImage: `url(${IMAGEM_URL})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        padding: '0 24px 48px',
      }}
    >
      <div className="w-[320px] max-w-full h-1 rounded-full overflow-hidden bg-white/10">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #e6198c, #8b1fd6)' }}
        />
      </div>
      <p className="mt-3 text-[11px] font-semibold tracking-[0.25em] text-white/70">
        {pct}%
      </p>
    </div>
  );
}