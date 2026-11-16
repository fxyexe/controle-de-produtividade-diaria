import React from 'react';
import { AlertTriangle } from 'lucide-react';

export default function AvisoFechamentoTurno({ segundos }) {
  if (segundos === null) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white border-4 border-amber-500 shadow-2xl p-8 text-center">
        <AlertTriangle className="w-16 h-16 text-amber-500 mx-auto" />
        <h2 className="mt-3 text-3xl font-bold text-slate-900">Fim do turno</h2>
        <p className="mt-2 text-base text-slate-600">
          A folha de produção será fechada automaticamente.
        </p>
        <div className="mt-5 text-7xl font-bold text-red-600 leading-none">{segundos}s</div>
      </div>
    </div>
  );
}