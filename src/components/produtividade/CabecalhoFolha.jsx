import React from 'react';
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function CabecalhoFolha({ data, dimensoes, onUpdateDimensoes, readOnly = false }) {
    const dataFormatada = data ? format(new Date(data), "dd/MM/yyyy", { locale: ptBR }) : '';
    
    return (
        <div className="bg-white border border-slate-200 rounded-lg p-4 mb-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center">
                        <span className="text-white font-bold text-lg">B</span>
                    </div>
                    <div>
                        <h1 className="text-lg font-bold text-slate-800">Brasnile Industrial Ltda</h1>
                        <p className="text-sm text-slate-500">PRODUTIVIDADE DAS EQUIPES POR HORA</p>
                    </div>
                </div>
                <div className="text-right">
                    <p className="text-xs text-slate-500">RP-03 | Revisão: 01</p>
                    <p className="text-xs text-slate-500">Aprovado: Mario</p>
                </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-4 border-t border-slate-200">
                <div>
                    <label className="text-sm font-medium text-slate-700">DATA:</label>
                    <div className="mt-1 px-3 py-2 bg-slate-100 rounded-md text-slate-800 font-semibold">
                        {dataFormatada}
                    </div>
                </div>
                <div>
                    <label className="text-sm font-medium text-slate-700">DIMENSÕES:</label>
                    <Input
                        value={dimensoes || ''}
                        onChange={(e) => onUpdateDimensoes(e.target.value)}
                        placeholder="Ex: 18MM+C+241x122 (39-38,7)7L"
                        className="mt-1"
                        readOnly={readOnly}
                    />
                </div>
            </div>
        </div>
    );
}