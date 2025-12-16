import React from 'react';
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function CabecalhoFolha({ data, descricao }) {
    const dataFormatada = data ? format(parseISO(data + 'T12:00:00'), "dd/MM/yyyy", { locale: ptBR }) : '';
    
    return (
        <div className="bg-white border border-slate-200 rounded-lg p-4 mb-4 flex-1">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center">
                        <span className="text-white font-bold text-lg">B</span>
                    </div>
                    <div>
                        <h1 className="text-lg font-bold text-slate-800">Brasnile Industrial Ltda</h1>
                        <p className="text-sm text-slate-500">PRODUTIVIDADE DAS EQUIPES POR HORA</p>
                        {descricao && <p className="text-sm font-medium text-blue-600">{descricao}</p>}
                    </div>
                </div>
                <div className="flex items-center gap-6">
                    <div>
                        <p className="text-sm font-medium text-slate-700">DATA:</p>
                        <p className="text-lg font-bold text-slate-800">{dataFormatada}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-xs text-slate-500">RP-03 | Revisão: 01</p>
                        <p className="text-xs text-slate-500">Aprovado: Mario</p>
                    </div>
                </div>
            </div>
        </div>
    );
}