import React, { useState } from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Pencil, X, Check, Copy } from "lucide-react";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";

const HORAS = ['08:00', '09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];
const EQUIPES = Array.from({ length: 14 }, (_, i) => String(i + 1).padStart(2, '0'));

export default function TabelaProdutividade({ 
    producao, 
    dimensoesPorHora,
    onUpdateProducao, 
    onUpdateDimensao,
    readOnly = false 
}) {
    const [editando, setEditando] = useState(null); // {equipe, hora}
    const [dimensaoTemp, setDimensaoTemp] = useState({ espessura: '', largura: '', comprimento: '' });

    const handleChange = (horaIdx, equipeKey, value) => {
        if (readOnly) return;
        const newProducao = [...producao];
        const numValue = value === '' ? null : Number(value);
        newProducao[horaIdx] = {
            ...newProducao[horaIdx],
            [equipeKey]: numValue
        };
        
        // Calcular total da linha
        let total = 0;
        EQUIPES.forEach(eq => {
            const key = `equipe${eq}`;
            const val = key === equipeKey ? numValue : newProducao[horaIdx][key];
            if (val && !isNaN(val)) total += val;
        });
        newProducao[horaIdx].total = total;
        
        onUpdateProducao(newProducao);
    };

    const calcularTotalEquipe = (equipeKey) => {
        return producao.reduce((acc, row) => {
            const val = row[equipeKey];
            return acc + (val && !isNaN(val) ? val : 0);
        }, 0);
    };

    const calcularTotalGeral = () => {
        return producao.reduce((acc, row) => acc + (row.total || 0), 0);
    };

    const getDimensao = (equipeNum, hora) => {
        const key = `${equipeNum}_${hora}`;
        return dimensoesPorHora?.[key] || null;
    };

    const getDimensaoDisplay = (equipeNum, hora) => {
        const dim = getDimensao(equipeNum, hora);
        if (!dim || (!dim.espessura && !dim.largura && !dim.comprimento)) return null;
        return `${dim.espessura || 0}x${dim.largura || 0}x${dim.comprimento || 0}`;
    };

    const calcularM3Celula = (equipeNum, horaIdx) => {
        const hora = HORAS[horaIdx];
        const dim = getDimensao(equipeNum, hora);
        const qtd = producao[horaIdx]?.[`equipe${equipeNum}`] || 0;
        
        if (!dim || !dim.espessura || !dim.largura || !dim.comprimento || !qtd) {
            return 0;
        }
        
        const espessuraM = dim.espessura / 1000;
        const larguraM = dim.largura / 1000;
        const comprimentoM = dim.comprimento / 1000;
        
        return qtd * espessuraM * larguraM * comprimentoM;
    };

    const calcularM3Equipe = (equipeNum) => {
        return HORAS.reduce((acc, _, horaIdx) => acc + calcularM3Celula(equipeNum, horaIdx), 0);
    };

    const calcularTotalM3 = () => {
        return EQUIPES.reduce((acc, eq) => acc + calcularM3Equipe(eq), 0);
    };

    const iniciarEdicao = (equipeNum, hora) => {
        const dim = getDimensao(equipeNum, hora);
        setDimensaoTemp({
            espessura: dim?.espessura || '',
            largura: dim?.largura || '',
            comprimento: dim?.comprimento || ''
        });
        setEditando({ equipe: equipeNum, hora });
    };

    const salvarDimensao = () => {
        if (!editando) return;
        onUpdateDimensao(editando.equipe, editando.hora, {
            espessura: Number(dimensaoTemp.espessura) || 0,
            largura: Number(dimensaoTemp.largura) || 0,
            comprimento: Number(dimensaoTemp.comprimento) || 0
        });
        setEditando(null);
    };

    const copiarParaBaixo = (equipeNum, horaAtual) => {
        const horaIdx = HORAS.indexOf(horaAtual);
        const dim = getDimensao(equipeNum, horaAtual);
        
        if (!dim) return;
        
        // Copiar para todos os horários abaixo
        for (let i = horaIdx + 1; i < HORAS.length; i++) {
            onUpdateDimensao(equipeNum, HORAS[i], { ...dim });
        }
        setEditando(null);
    };

    return (
        <TooltipProvider>
            <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                    <thead>
                        <tr className="bg-slate-100">
                            <th className="border border-slate-300 px-2 py-2 text-left font-semibold text-slate-700 min-w-[60px]">
                                HORA
                            </th>
                            {EQUIPES.map(eq => (
                                <th key={eq} className="border border-slate-300 px-1 py-2 text-center font-semibold text-slate-700 min-w-[80px]">
                                    <div className="text-xs text-slate-500">Equipe</div>
                                    <div>{eq}</div>
                                </th>
                            ))}
                            <th className="border border-slate-300 px-2 py-2 text-center font-semibold text-slate-700 bg-slate-200 min-w-[60px]">
                                Total
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {HORAS.map((hora, horaIdx) => (
                            <tr key={hora} className="hover:bg-slate-50 transition-colors">
                                <td className="border border-slate-300 px-2 py-1 font-medium text-slate-700 bg-slate-50">
                                    {hora}
                                </td>
                                {EQUIPES.map(eq => {
                                    const equipeKey = `equipe${eq}`;
                                    const value = producao[horaIdx]?.[equipeKey];
                                    const dimensaoDisplay = getDimensaoDisplay(eq, hora);
                                    const isEditing = editando?.equipe === eq && editando?.hora === hora;
                                    
                                    return (
                                        <td key={eq} className="border border-slate-300 p-0 relative">
                                            {/* Linha de dimensão */}
                                            <div className="bg-blue-50 border-b border-blue-100">
                                                {readOnly ? (
                                                    <div className="text-[10px] text-blue-600 text-center py-0.5 px-1 truncate">
                                                        {dimensaoDisplay || '-'}
                                                    </div>
                                                ) : (
                                                    <Popover open={isEditing} onOpenChange={(open) => !open && setEditando(null)}>
                                                        <PopoverTrigger asChild>
                                                            <button
                                                                onClick={() => iniciarEdicao(eq, hora)}
                                                                className="w-full text-[10px] text-blue-600 py-0.5 px-1 hover:bg-blue-100 flex items-center justify-center gap-0.5 truncate"
                                                            >
                                                                {dimensaoDisplay || <span className="text-slate-400">dim</span>}
                                                                <Pencil className="w-2.5 h-2.5 text-slate-400 flex-shrink-0" />
                                                            </button>
                                                        </PopoverTrigger>
                                                        <PopoverContent className="w-72 p-3" align="start">
                                                            <div className="space-y-3">
                                                                <div>
                                                                    <p className="font-medium text-sm">Dimensão - Equipe {eq}</p>
                                                                    <p className="text-xs text-slate-500">Horário: {hora}</p>
                                                                </div>
                                                                <p className="text-xs text-slate-500">Informe em milímetros (mm)</p>
                                                                <div className="grid grid-cols-3 gap-2">
                                                                    <div>
                                                                        <label className="text-xs text-slate-600">Espessura</label>
                                                                        <Input
                                                                            type="number"
                                                                            value={dimensaoTemp.espessura}
                                                                            onChange={(e) => setDimensaoTemp({...dimensaoTemp, espessura: e.target.value})}
                                                                            placeholder="6"
                                                                            className="h-8 text-sm"
                                                                        />
                                                                    </div>
                                                                    <div>
                                                                        <label className="text-xs text-slate-600">Largura</label>
                                                                        <Input
                                                                            type="number"
                                                                            value={dimensaoTemp.largura}
                                                                            onChange={(e) => setDimensaoTemp({...dimensaoTemp, largura: e.target.value})}
                                                                            placeholder="1220"
                                                                            className="h-8 text-sm"
                                                                        />
                                                                    </div>
                                                                    <div>
                                                                        <label className="text-xs text-slate-600">Comprimento</label>
                                                                        <Input
                                                                            type="number"
                                                                            value={dimensaoTemp.comprimento}
                                                                            onChange={(e) => setDimensaoTemp({...dimensaoTemp, comprimento: e.target.value})}
                                                                            placeholder="2440"
                                                                            className="h-8 text-sm"
                                                                        />
                                                                    </div>
                                                                </div>
                                                                <div className="flex justify-between gap-2 pt-2">
                                                                    <Button 
                                                                        size="sm" 
                                                                        variant="outline"
                                                                        onClick={() => copiarParaBaixo(eq, hora)}
                                                                        className="text-xs"
                                                                    >
                                                                        <Copy className="w-3 h-3 mr-1" />
                                                                        Copiar p/ baixo
                                                                    </Button>
                                                                    <div className="flex gap-2">
                                                                        <Button 
                                                                            size="sm" 
                                                                            variant="outline"
                                                                            onClick={() => setEditando(null)}
                                                                        >
                                                                            <X className="w-3 h-3" />
                                                                        </Button>
                                                                        <Button 
                                                                            size="sm"
                                                                            onClick={salvarDimensao}
                                                                            className="bg-blue-600 hover:bg-blue-700"
                                                                        >
                                                                            <Check className="w-3 h-3" />
                                                                        </Button>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </PopoverContent>
                                                    </Popover>
                                                )}
                                            </div>
                                            
                                            {/* Input de quantidade */}
                                            <Input
                                                type="number"
                                                value={value ?? ''}
                                                onChange={(e) => handleChange(horaIdx, equipeKey, e.target.value)}
                                                className="w-full h-8 text-center border-0 rounded-none focus:ring-2 focus:ring-blue-500 focus:z-10"
                                                readOnly={readOnly}
                                                min="0"
                                            />
                                        </td>
                                    );
                                })}
                                <td className="border border-slate-300 px-2 py-1 text-center font-semibold bg-slate-100 text-slate-800">
                                    {producao[horaIdx]?.total || 0}
                                </td>
                            </tr>
                        ))}
                        
                        {/* Linha de TOTAL */}
                        <tr className="bg-slate-200 font-bold">
                            <td className="border border-slate-300 px-2 py-2 text-slate-800">
                                TOTAL:
                            </td>
                            {EQUIPES.map(eq => (
                                <td key={eq} className="border border-slate-300 px-1 py-2 text-center text-slate-800">
                                    {calcularTotalEquipe(`equipe${eq}`)}
                                </td>
                            ))}
                            <td className="border border-slate-300 px-2 py-2 text-center bg-blue-600 text-white">
                                {calcularTotalGeral()}
                            </td>
                        </tr>
                        
                        {/* Linha de TOTAL M³ */}
                        <tr className="bg-green-100 font-bold">
                            <td className="border border-slate-300 px-2 py-2 text-green-800">
                                TOTAL M³:
                            </td>
                            {EQUIPES.map(eq => (
                                <td key={eq} className="border border-slate-300 px-1 py-2 text-center text-green-800 text-xs">
                                    {calcularM3Equipe(eq).toFixed(3)}
                                </td>
                            ))}
                            <td className="border border-slate-300 px-2 py-2 text-center bg-green-600 text-white">
                                {calcularTotalM3().toFixed(3)}
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </TooltipProvider>
    );
}