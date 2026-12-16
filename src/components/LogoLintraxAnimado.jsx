import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Logo "LINTRAXPROD" — marca animada (GIF com o símbolo colorido + LINTRAXPROD / DESDE 2026).
 * O GIF é maior que a logo; exibimos só o recorte da marca.
 */
const LOGO_URL = 'https://base44.app/api/apps/6932e02052a59cfe50d4ca00/files/mp/public/6932e02052a59cfe50d4ca00/5139b1454e1f806b3e5582dce4788f74_lintraxprod-logo.gif';

export default function LogoLintraxAnimado({ className }) {
  return (
    <div
      role="img"
      aria-label="LINTRAXPROD — Desde 2026"
      className={cn('bg-no-repeat select-none', className)}
      style={{
        width: 300,
        height: 254,
        backgroundImage: `url(${LOGO_URL})`,
        backgroundSize: '407px 302px',
        backgroundPosition: '-56px -12px',
      }}
    />
  );
}