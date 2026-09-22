import React from 'react';
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function CabecalhoFolha({ data, descricao, children }) {
    const dataFormatada = data ? format(parseISO(data + 'T12:00:00'), "dd/MM/yyyy", { locale: ptBR }) : '';
    
    return (
        <div className="bg-gradient-to-r from-white to-blue-50/50 border border-slate-200 rounded-xl p-6 mb-4 flex-1 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex items-center gap-4">
                    <img 
                        src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d6b3cd22b_image.png" 
                        alt="Brasnile Industrial LTDA" 
                        className="h-16 object-contain"
                    />
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm text-slate-600 font-medium">PRODUTIVIDADE DAS EQUIPES POR HORA</p>
                            {children}
                        </div>
                        {descricao && <p className="text-sm font-semibold text-blue-600 mt-1">{descricao}</p>}
                    </div>
                </div>
                <div className="flex items-center gap-8">
                    <div className="bg-white px-4 py-3 rounded-lg border border-slate-200">
                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1">Data</p>
                        <p className="text-xl font-bold text-blue-600">{dataFormatada}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-xs text-slate-500 font-medium">RP-03 | Revisão: 01</p>
                        <p className="text-xs text-slate-500">Aprovado: Mario</p>
                    </div>
                </div>
            </div>
        </div>
    );
}