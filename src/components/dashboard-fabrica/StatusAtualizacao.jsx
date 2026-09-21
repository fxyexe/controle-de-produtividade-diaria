import React from 'react';
import { Check, Loader2 } from 'lucide-react';

export default function StatusAtualizacao({ atualizando }) {
    return (
        <div className="mt-8 flex justify-center pb-2">
            {atualizando ? (
                <div className="flex items-center gap-2 text-slate-300">
                    <Loader2 className="w-6 h-6 animate-spin" />
                    <span className="font-bold text-xl">Atualizando...</span>
                </div>
            ) : (
                <div className="flex items-center gap-2 text-emerald-400">
                    <Check className="w-6 h-6" />
                    <span className="font-bold text-xl">Atualizado</span>
                </div>
            )}
        </div>
    );
}