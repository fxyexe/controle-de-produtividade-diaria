import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Logo "LINTRAXPROD" — marca nova (símbolo colorido + LINTRAXPROD / DESDE 2026).
 * A arte vem de uma imagem maior; exibimos só o recorte da logo.
 */
const LOGO_URL = 'https://base44.app/api/apps/6932e02052a59cfe50d4ca00/files/mp/public/6932e02052a59cfe50d4ca00/9a51f8c8df200db5bf820b937930ce0a_lintraxprod-logo.png';

export default function LogoLintraxAnimado({ className }) {
  return (
    <div
      role="img"
      aria-label="LINTRAXPROD — Desde 2026"
      className={cn('bg-no-repeat select-none', className)}
      style={{
        width: 300,
        height: 201,
        backgroundImage: `url(${LOGO_URL})`,
        backgroundSize: '589px 632px',
        backgroundPosition: '-148px -35px',
      }}
    />
  );
}