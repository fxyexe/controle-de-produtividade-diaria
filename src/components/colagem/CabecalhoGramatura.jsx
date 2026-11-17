import React from 'react';

export default function CabecalhoGramatura({ data, responsavel, turno, onCampo, bloqueada }) {
    const dataFormatada = data ? data.split('-').reverse().join('/') : '__/__/____';

    return (
        <div className="border-2 border-slate-800 bg-white">
            <div className="flex items-stretch border-b-2 border-slate-800">
                <div className="w-52 border-r-2 border-slate-800 flex items-center justify-center p-3">
                    <img
                        src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d6b3cd22b_image.png"
                        alt="Brasnile Industrial LTDA"
                        className="h-12 object-contain"
                    />
                </div>
                <div className="flex-1 flex items-center justify-center p-3 border-r-2 border-slate-800">
                    <h1 className="text-xl md:text-2xl font-bold tracking-wide text-slate-900 text-center">
                        RELATÓRIO GRAMATURA
                    </h1>
                </div>
                <div className="w-40 p-2 text-center text-[11px] leading-tight text-slate-700">
                    <div className="font-bold">RQ-07</div>
                    <div>Revisão: 06</div>
                    <div>Data: 25/06/2026</div>
                    <div>Aprovado: Taynne</div>
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 p-3 text-sm">
                <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800">Data:</span>
                    <span className="font-semibold text-slate-900 tabular-nums">{dataFormatada}</span>
                </div>
                <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                    <span className="font-bold text-slate-800">Responsável:</span>
                    <input
                        value={responsavel || ''}
                        onChange={(e) => onCampo('responsavel', e.target.value)}
                        readOnly={bloqueada}
                        placeholder="nome do responsável"
                        className="flex-1 min-w-0 h-8 border-b border-slate-500 bg-transparent px-1 text-sm focus:outline-none focus:bg-amber-50"
                    />
                </div>
                <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800">Turno:</span>
                    {['dia', 'noite'].map((t) => (
                        <button
                            key={t}
                            type="button"
                            disabled={bloqueada}
                            onClick={() => onCampo('turno', t)}
                            className={`px-2 py-1 rounded border text-xs font-semibold capitalize transition-colors ${
                                turno === t
                                    ? 'bg-slate-900 text-white border-slate-900'
                                    : 'bg-white text-slate-600 border-slate-400 hover:bg-slate-100'
                            }`}
                        >
                            {t}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}