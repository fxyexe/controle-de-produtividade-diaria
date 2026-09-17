import React from 'react';
import { Check, Loader2 } from 'lucide-react';

export default function StatusAtualizacao({ atualizando }) {
    return (
        <div className="mt-8 flex justify-center pb-2">
            {atualizando ? (
                <div className="flex items-center gap-2 text-slate-300">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="font-bold text-lg">Atualizando...</span>
                </div>
            ) : (
                <div className="flex items-center gap-2 text-emerald-400">
                    <Check className="w-5 h-5" />
                    <span className="font-bold text-lg">Atualizado</span>
                </div>
            )}
        </div>
    );
}