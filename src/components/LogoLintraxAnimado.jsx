import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Logo "LINTRAXPROD" — marca animada (GIF inteiro, sem recorte).
 */
const LOGO_URL = 'https://base44.app/api/apps/6932e02052a59cfe50d4ca00/files/mp/public/6932e02052a59cfe50d4ca00/5139b1454e1f806b3e5582dce4788f74_lintraxprod-logo.gif';

export default function LogoLintraxAnimado({ className }) {
  return (
    <img
      src={LOGO_URL}
      alt="LINTRAXPROD — Desde 2026"
      className={cn('w-full max-w-sm h-auto object-contain select-none', className)}
    />
  );
}