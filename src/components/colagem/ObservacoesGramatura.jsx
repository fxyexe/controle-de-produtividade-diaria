import React from 'react';

// Campo de observações do rodapé da folha de gramatura
export default function ObservacoesGramatura({ valor, onChange, bloqueada }) {
    return (
        <div className="border-t-2 border-slate-800 bg-white px-2 py-1">
            <div className="flex items-start gap-2">
                <span className="pt-1.5 text-[10px] font-semibold text-slate-600 whitespace-nowrap">
                    OBS:
                </span>
                <textarea
                    value={valor || ''}
                    onChange={onChange}
                    readOnly={bloqueada}
                    rows={3}
                    placeholder="Observações do relatório..."
                    className="flex-1 min-w-0 resize-y bg-transparent px-1 py-1 text-[12px] leading-relaxed text-slate-800 focus:outline-none focus:bg-amber-50"
                />
            </div>
        </div>
    );
}