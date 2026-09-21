import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Logo "LINTRAXPROD" — imagem oficial, sem modificações.
 */
export default function LogoLintraxAnimado({ className }) {
  return (
    <div className="flex items-center justify-center" aria-label="LINTRAXPROD">
      <img
        src="https://media.base44.com/images/public/6932e02052a59cfe50d4ca00/76b027c31_image.png"
        alt="LINTRAXPROD — Desde 2026"
        className={cn('w-full max-w-sm h-auto object-contain select-none', className)}
      />
    </div>
  );
}