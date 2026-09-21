import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Logo "LintraxProd": ícone folha/chama com gradiente laranja → roxo,
 * nome em preto com brilho que varre do L ao d, piscando no final,
 * e subtítulo "Production Control System".
 */
export default function LogoLintraxAnimado({ className }) {
  return (
    <div className="flex items-center justify-center gap-3" aria-label="LintraxProd">
      <svg viewBox="0 0 48 48" className="h-14 w-14 sm:h-16 sm:w-16 shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id="lintraxprod-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FF8C00" />
            <stop offset="55%" stopColor="#FF5E3A" />
            <stop offset="100%" stopColor="#800080" />
          </linearGradient>
        </defs>
        <path
          d="M24 4C13.5 10.5 7 19 7 27.5 7 37 14.5 44 24 44s17-7 17-16.5C41 19 34.5 10.5 24 4zm0 7c7 5.5 11.5 12.2 11.5 18 0 6.6-4.8 11-11.5 11s-11.5-4.4-11.5-11c0-5.8 4.5-12.5 11.5-18z"
          fill="url(#lintraxprod-grad)"
        />
        <path
          d="M24 13.5c-5.2 4.6-8.8 10.4-8.8 15.6 0 5.9 3.9 9.4 8.8 9.4s8.8-3.5 8.8-9.4c0-5.2-3.6-11-8.8-15.6z"
          fill="url(#lintraxprod-grad)"
        />
      </svg>
      <div className="flex flex-col items-start">
        <h1
          className={cn(
            'lintraxprod-shimmer font-extrabold tracking-tight select-none',
            'text-4xl sm:text-5xl',
            className
          )}
        >
          LintraxProd
        </h1>
        <p className="text-xs sm:text-sm font-medium text-slate-700 tracking-wide mt-1">
          Production Control System
        </p>
      </div>
    </div>
  );
}