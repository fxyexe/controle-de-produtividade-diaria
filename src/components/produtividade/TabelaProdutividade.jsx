import React, { useState } from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Pencil, X, Check } from "lucide-react";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";

const HORAS = ['08:00', '09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];
const EQUIPES = Array.from({ length: 14 }, (_, i) => String(i + 1).padStart(2, '0'));

export default function TabelaProdutividade({ 
    producao, 
    equipes,
    onUpdateProducao, 
    onUpdateEquipe,
    readOnly = false,
    totalM3Fixo = null
}) {
    const [editandoEquipe, setEditandoEquipe] = useState(null);
    const [dimensaoTemp, setDimensaoTemp] = useState({ espessura: '', largura: '', comprimento: '', qualidade: '', contrato: '' });

    const handleChange = (horaIdx, equipeKey, value) => {
        if (readOnly) return;
        const newProducao = [...producao];
        const numValue = value === '' ? null : Number(value);
        newProducao[horaIdx] = {
            ...newProducao[horaIdx],
            [equipeKey]: numValue
        };
        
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

    const getEquipeConfig = (numero) => {
        return equipes?.find(e => e.numero === numero) || { numero, dimensao: '', espessura_mm: 0, largura_mm: 0, comprimento_mm: 0 };
    };

    const calcularM3Equipe = (equipeNum) => {
        const config = getEquipeConfig(equipeNum);
        const totalPecas = calcularTotalEquipe(`equipe${equipeNum}`);
        
        if (!config.espessura_mm || !config.largura_mm || !config.comprimento_mm || !totalPecas) {
            return 0;
        }
        
        const espessuraM = config.espessura_mm / 1000;
        const larguraM = config.largura_mm / 1000;
        const comprimentoM = config.comprimento_mm / 1000;
        
        return totalPecas * espessuraM * larguraM * comprimentoM;
    };

    const calcularTotalM3 = () => {
        return EQUIPES.reduce((acc, eq) => acc + calcularM3Equipe(eq), 0);
    };

    const calcularM3Hora = (horaIdx) => {
        let totalM3 = 0;
        EQUIPES.forEach(eq => {
            const config = getEquipeConfig(eq);
            const qtd = producao[horaIdx]?.[`equipe${eq}`] || 0;
            
            if (config.espessura_mm && config.largura_mm && config.comprimento_mm && qtd) {
                const m3 = qtd * (config.espessura_mm / 1000) * (config.largura_mm / 1000) * (config.comprimento_mm / 1000);
                totalM3 += m3;
            }
        });
        return totalM3;
    };

    const iniciarEdicao = (equipeNum) => {
        const config = getEquipeConfig(equipeNum);
        setDimensaoTemp({
            espessura: config.espessura_mm || '',
            largura: config.largura_mm || '',
            comprimento: config.comprimento_mm || '',
            qualidade: config.qualidade || '',
            contrato: config.contrato || ''
        });
        setEditandoEquipe(equipeNum);
    };

    const salvarDimensao = (equipeNum) => {
        const dimensaoStr = `${dimensaoTemp.espessura}x${dimensaoTemp.largura}x${dimensaoTemp.comprimento}`;
        onUpdateEquipe(equipeNum, {
            numero: equipeNum,
            dimensao: dimensaoStr,
            espessura_mm: Number(dimensaoTemp.espessura) || 0,
            largura_mm: Number(dimensaoTemp.largura) || 0,
            comprimento_mm: Number(dimensaoTemp.comprimento) || 0,
            qualidade: dimensaoTemp.qualidade || '',
            contrato: dimensaoTemp.contrato || ''
        });
        setEditandoEquipe(null);
    };

    return (
        <div>
            <table className="w-full border-collapse text-[10px]">
                <thead>
                    <tr className="bg-blue-50">
                        <th className="border border-slate-300 px-1 py-1 text-left font-medium text-slate-600 text-xs w-[60px]">
                            DIM
                        </th>
                        {EQUIPES.map(eq => {
                            const config = getEquipeConfig(eq);
                            return (
                                <th key={eq} className="border border-slate-300 px-0.5 py-1 text-center w-[50px]">
                                    {readOnly ? (
                                        <div className="text-[9px] text-blue-700 font-normal">
                                            <div>{config.dimensao || '-'}</div>
                                            {(config.qualidade || config.contrato) && (
                                                <div className="text-[8px] text-slate-500">
                                                    {config.qualidade && <span>{config.qualidade}</span>}
                                                    {config.qualidade && config.contrato && <span> | </span>}
                                                    {config.contrato && <span>{config.contrato}</span>}
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <Popover open={editandoEquipe === eq} onOpenChange={(open) => !open && setEditandoEquipe(null)}>
                                            <PopoverTrigger asChild>
                                                <button
                                                    onClick={() => iniciarEdicao(eq)}
                                                    className="w-full text-[9px] text-blue-700 font-normal hover:bg-blue-100 rounded px-0.5 py-0.5 flex flex-col items-center justify-center"
                                                >
                                                    <div className="flex items-center gap-0.5">
                                                        {config.dimensao || <span className="text-slate-400">-</span>}
                                                        <Pencil className="w-2 h-2 text-slate-400" />
                                                    </div>
                                                    {(config.qualidade || config.contrato) && (
                                                        <div className="text-[8px] text-slate-500 truncate max-w-full">
                                                            {config.qualidade && <span>{config.qualidade}</span>}
                                                            {config.qualidade && config.contrato && <span> | </span>}
                                                            {config.contrato && <span>{config.contrato}</span>}
                                                        </div>
                                                    )}
                                                </button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-72 p-3">
                                                <div className="space-y-2">
                                                    <p className="font-medium text-sm">Dimensão Equipe {eq}</p>
                                                    <p className="text-xs text-slate-500">Informe em milímetros (mm)</p>
                                                    <div className="grid grid-cols-3 gap-2">
                                                        <div>
                                                            <label className="text-xs text-slate-600">Espessura</label>
                                                            <Input
                                                                type="number"
                                                                value={dimensaoTemp.espessura}
                                                                onChange={(e) => setDimensaoTemp({...dimensaoTemp, espessura: e.target.value})}
                                                                placeholder="18"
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
                                                    <div className="grid grid-cols-2 gap-2 pt-2 border-t">
                                                        <div>
                                                            <label className="text-xs text-slate-600">Qualidade</label>
                                                            <Input
                                                                value={dimensaoTemp.qualidade}
                                                                onChange={(e) => setDimensaoTemp({...dimensaoTemp, qualidade: e.target.value})}
                                                                placeholder="Premium"
                                                                className="h-8 text-sm"
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="text-xs text-slate-600">Contrato</label>
                                                            <Input
                                                                value={dimensaoTemp.contrato}
                                                                onChange={(e) => setDimensaoTemp({...dimensaoTemp, contrato: e.target.value})}
                                                                placeholder="Nº contrato"
                                                                className="h-8 text-sm"
                                                            />
                                                        </div>
                                                    </div>
                                                    <div className="flex justify-end gap-2 pt-2">
                                                        <Button size="sm" variant="outline" onClick={() => setEditandoEquipe(null)}>
                                                            <X className="w-3 h-3 mr-1" /> Cancelar
                                                        </Button>
                                                        <Button size="sm" onClick={() => salvarDimensao(eq)} className="bg-blue-600 hover:bg-blue-700">
                                                            <Check className="w-3 h-3 mr-1" /> Salvar
                                                        </Button>
                                                    </div>
                                                </div>
                                            </PopoverContent>
                                        </Popover>
                                    )}
                                </th>
                            );
                        })}
                        <th className="border border-slate-300 px-1 py-1 bg-slate-200 w-[70px]"></th>
                    </tr>
                    
                    <tr className="bg-slate-100">
                        <th className="border border-slate-300 px-1 py-1 text-left font-semibold text-slate-700 w-[60px]">
                            HORA
                        </th>
                        {EQUIPES.map(eq => (
                            <th key={eq} className="border border-slate-300 px-0.5 py-1 text-center font-semibold text-slate-700 w-[50px]">
                                <div className="text-[8px] text-slate-500">Eq</div>
                                <div className="text-[10px]">{eq}</div>
                            </th>
                        ))}
                        <th className="border border-slate-300 px-1 py-1 text-center font-semibold text-slate-700 bg-slate-200 w-[70px]">
                            Total
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {HORAS.map((hora, horaIdx) => {
                        const dimensaoMudanca = producao[horaIdx]?.dimensaoMudanca;
                        return (
                            <React.Fragment key={hora}>
                                {dimensaoMudanca && (
                                    <tr className="bg-amber-100">
                                        <td colSpan={EQUIPES.length + 2} className="border border-amber-300 px-2 py-1 text-amber-800 font-medium text-xs">
                                            📐 Mudança de dimensão: <span className="font-bold">{dimensaoMudanca}</span>
                                        </td>
                                    </tr>
                                )}
                                <tr className="hover:bg-slate-50 transition-colors">
                                    <td className="border border-slate-300 px-1 py-0.5 font-medium text-slate-700 bg-slate-50 text-[10px]">
                                        {hora}
                                    </td>
                                    {EQUIPES.map(eq => {
                                        const equipeKey = `equipe${eq}`;
                                        const value = producao[horaIdx]?.[equipeKey];
                                        return (
                                            <td key={eq} className="border border-slate-300 p-0">
                                                <Input
                                                    type="number"
                                                    value={value ?? ''}
                                                    onChange={(e) => handleChange(horaIdx, equipeKey, e.target.value)}
                                                    className="w-full h-7 text-center border-0 rounded-none focus:ring-2 focus:ring-blue-500 focus:z-10 text-[10px] px-0.5"
                                                    readOnly={readOnly}
                                                    min="0"
                                                />
                                            </td>
                                        );
                                    })}
                                    <td className="border border-slate-300 px-1 py-0.5 text-center font-semibold bg-slate-100 w-[70px]">
                                        <div className="text-slate-800 text-[10px]">{producao[horaIdx]?.total || 0} pç</div>
                                        <div className="text-[9px] text-green-700 font-normal">
                                            {calcularM3Hora(horaIdx).toFixed(3)} m³
                                        </div>
                                    </td>
                                </tr>
                            </React.Fragment>
                        );
                    })}
                    
                    <tr className="bg-slate-200 font-bold">
                        <td className="border border-slate-300 px-1 py-1 text-slate-800 text-[10px]">TOTAL:</td>
                        {EQUIPES.map(eq => (
                            <td key={eq} className="border border-slate-300 px-0.5 py-1 text-center text-slate-800 text-[10px]">
                                {calcularTotalEquipe(`equipe${eq}`)}
                            </td>
                        ))}
                        <td className="border border-slate-300 px-1 py-1 text-center bg-blue-600 text-white text-[10px]">
                            {calcularTotalGeral()}
                        </td>
                    </tr>
                    
                    <tr className="bg-green-100 font-bold">
                        <td className="border border-slate-300 px-1 py-1 text-green-800 text-[10px]">TOTAL M³:</td>
                        {EQUIPES.map(eq => (
                            <td key={eq} className="border border-slate-300 px-0.5 py-1 text-center text-green-800 text-[9px]">
                                {totalM3Fixo ? (totalM3Fixo.porEquipe?.[eq]?.toFixed(3) || '0.000') : calcularM3Equipe(eq).toFixed(3)}
                            </td>
                        ))}
                        <td className="border border-slate-300 px-1 py-1 text-center bg-green-600 text-white text-[9px]">
                            {totalM3Fixo ? (totalM3Fixo.total?.toFixed(3) || '0.000') : calcularTotalM3().toFixed(3)}
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    );
}