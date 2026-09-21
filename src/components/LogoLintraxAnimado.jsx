import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Logo "LINTRAX ERP" em laranja com brilho branco que varre do L até o P.
 * Quando o brilho chega no P, o texto pisca — e o ciclo recomeça.
 */
export default function LogoLintraxAnimado({ className }) {
  return (
    <div className="flex items-center justify-center" aria-label="LINTRAX ERP">
      <h1
        className={cn(
          'lintrax-shimmer font-extrabold tracking-wide select-none',
          'text-4xl sm:text-5xl md:text-6xl',
          className
        )}
      >
        LINTRAX ERP
      </h1>
    </div>
  );
}