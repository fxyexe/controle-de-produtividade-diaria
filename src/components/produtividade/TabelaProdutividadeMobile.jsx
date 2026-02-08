import React, { useState } from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Pencil, X, Check, Package, ChevronDown, ChevronUp } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";

export default function TabelaProdutividadeMobile({ 
    producao, 
    equipes,
    onUpdateProducao, 
    onUpdateEquipe,
    readOnly = false,
    totalM3Fixo = null
}) {
    const HORAS = producao.map(row => row.hora);
    const EQUIPES = equipes.map(eq => eq.numero);
    const [equipeSelecionada, setEquipeSelecionada] = useState(EQUIPES[0] || '01');
    const [horaExpandida, setHoraExpandida] = useState(null);
    const [editandoEquipe, setEditandoEquipe] = useState(null);
    const [dimensaoTemp, setDimensaoTemp] = useState({ espessura: '', largura: '', comprimento: '' });

    const handleChange = (horaIdx, equipeKey, value) => {
        if (readOnly) return;
        const newProducao = producao.map((row, idx) => {
            if (idx === horaIdx) {
                const numValue = value === '' ? null : Number(value);
                const updatedRow = {
                    ...row,
                    [equipeKey]: numValue
                };
                
                let total = 0;
                EQUIPES.forEach(eq => {
                    const key = `equipe${eq}`;
                    const val = key === equipeKey ? numValue : updatedRow[key];
                    if (val && !isNaN(val)) total += val;
                });
                updatedRow.total = total;
                
                return updatedRow;
            }
            return row;
        });
        
        onUpdateProducao(newProducao);
    };

    const calcularTotalEquipe = (equipeKey) => {
        return producao.reduce((acc, row) => {
            const val = row[equipeKey];
            return acc + (val && !isNaN(val) ? val : 0);
        }, 0);
    };

    const getEquipeConfig = (numero) => {
        return equipes?.find(e => e.numero === numero) || { numero, dimensao: '', espessura_mm: 0, largura_mm: 0, comprimento_mm: 0 };
    };

    const iniciarEdicao = (equipeNum) => {
        const config = getEquipeConfig(equipeNum);
        setDimensaoTemp({
            espessura: config.espessura_mm || '',
            largura: config.largura_mm || '',
            comprimento: config.comprimento_mm || ''
        });
        setEditandoEquipe(equipeNum);
    };

    const salvarDimensao = (equipeNum) => {
        const config = getEquipeConfig(equipeNum);
        const dimensaoStr = `${dimensaoTemp.espessura}x${dimensaoTemp.largura}x${dimensaoTemp.comprimento}`;
        onUpdateEquipe(equipeNum, {
            numero: equipeNum,
            dimensao: dimensaoStr,
            espessura_mm: Number(dimensaoTemp.espessura) || 0,
            largura_mm: Number(dimensaoTemp.largura) || 0,
            comprimento_mm: Number(dimensaoTemp.comprimento) || 0,
            qualidade: config.qualidade || '',
            contrato: config.contrato || ''
        });
        setEditandoEquipe(null);
    };

    const calcularM3Equipe = (equipeNum) => {
        const config = getEquipeConfig(equipeNum);
        let totalM3 = 0;
        let materialAtual = config;
        let pecasSegmento = 0;
        
        producao.forEach((row) => {
            const qtd = row[`equipe${equipeNum}`] || 0;
            
            if (row.mudancasEquipes && row.mudancasEquipes[equipeNum]) {
                if (pecasSegmento > 0 && materialAtual.espessura_mm && materialAtual.largura_mm && materialAtual.comprimento_mm) {
                    const m3Segmento = pecasSegmento * (materialAtual.espessura_mm / 1000) * (materialAtual.largura_mm / 1000) * (materialAtual.comprimento_mm / 1000);
                    totalM3 += m3Segmento;
                }
                
                const mudanca = row.mudancasEquipes[equipeNum];
                materialAtual = {
                    espessura_mm: mudanca.espessura,
                    largura_mm: parseInt(mudanca.dimensao.split('x')[1]) || 0,
                    comprimento_mm: parseInt(mudanca.dimensao.split('x')[2]) || 0
                };
                pecasSegmento = qtd;
            } else {
                pecasSegmento += qtd;
            }
        });
        
        if (pecasSegmento > 0 && materialAtual.espessura_mm && materialAtual.largura_mm && materialAtual.comprimento_mm) {
            const m3Segmento = pecasSegmento * (materialAtual.espessura_mm / 1000) * (materialAtual.largura_mm / 1000) * (materialAtual.comprimento_mm / 1000);
            totalM3 += m3Segmento;
        }
        
        return totalM3;
    };

    const config = getEquipeConfig(equipeSelecionada);
    const equipeKey = `equipe${equipeSelecionada}`;
    const totalEquipe = calcularTotalEquipe(equipeKey);
    const m3Equipe = totalM3Fixo ? (totalM3Fixo.porEquipe?.[equipeSelecionada] || 0) : calcularM3Equipe(equipeSelecionada);

    return (
        <div className="space-y-4">
            {/* Seletor de Equipe */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="text-base">Selecione a Equipe</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-5 gap-2">
                        {EQUIPES.map(eq => (
                            <Button
                                key={eq}
                                onClick={() => setEquipeSelecionada(eq)}
                                variant={equipeSelecionada === eq ? 'default' : 'outline'}
                                className="h-12 text-sm"
                            >
                                {eq}
                            </Button>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* Info da Equipe */}
            <Card>
                <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center justify-between">
                        Equipe {equipeSelecionada}
                        {!readOnly && (
                            <Button size="sm" variant="ghost" onClick={() => iniciarEdicao(equipeSelecionada)}>
                                <Pencil className="w-4 h-4" />
                            </Button>
                        )}
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                    <div className="flex justify-between text-sm">
                        <span className="text-slate-600">Dimensão:</span>
                        <span className="font-medium">{config.dimensao || 'Não definida'}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-slate-600">Total Peças:</span>
                        <span className="font-bold">{totalEquipe}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-slate-600">Total M³:</span>
                        <span className="font-bold text-green-600">{m3Equipe.toFixed(3)}</span>
                    </div>
                </CardContent>
            </Card>

            {/* Entrada por Hora */}
            <div className="space-y-2">
                {HORAS.map((hora, horaIdx) => {
                    const value = producao[horaIdx]?.[equipeKey];
                    const isExpanded = horaExpandida === horaIdx;
                    const mudanca = producao[horaIdx]?.mudancasEquipes?.[equipeSelecionada];

                    return (
                        <Card key={hora} className={mudanca ? 'border-orange-300' : ''}>
                            <CardContent className="p-4">
                                <div className="flex items-center gap-3">
                                    <div className="flex-1">
                                        <div className="text-sm font-medium text-slate-600 mb-2">{hora}</div>
                                        {mudanca && (
                                            <div className="text-xs text-orange-700 mb-2 flex items-center gap-1">
                                                <Package className="w-3 h-3" />
                                                Mudança: {mudanca.dimensao}
                                            </div>
                                        )}
                                        <Input
                                            type="number"
                                            value={value ?? ''}
                                            onChange={(e) => handleChange(horaIdx, equipeKey, e.target.value)}
                                            className="h-12 text-lg text-center font-bold"
                                            readOnly={readOnly}
                                            min="0"
                                            placeholder="0"
                                        />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            {/* Dialog Editar Dimensão */}
            <Popover open={editandoEquipe === equipeSelecionada} onOpenChange={(open) => !open && setEditandoEquipe(null)}>
                <PopoverContent className="w-80">
                    <div className="space-y-3">
                        <p className="font-medium">Dimensão Equipe {equipeSelecionada}</p>
                        <div className="space-y-2">
                            <div>
                                <label className="text-xs text-slate-600">Espessura (mm)</label>
                                <Input
                                    type="number"
                                    value={dimensaoTemp.espessura}
                                    onChange={(e) => setDimensaoTemp({...dimensaoTemp, espessura: e.target.value})}
                                    className="h-10"
                                />
                            </div>
                            <div>
                                <label className="text-xs text-slate-600">Largura (mm)</label>
                                <Input
                                    type="number"
                                    value={dimensaoTemp.largura}
                                    onChange={(e) => setDimensaoTemp({...dimensaoTemp, largura: e.target.value})}
                                    className="h-10"
                                />
                            </div>
                            <div>
                                <label className="text-xs text-slate-600">Comprimento (mm)</label>
                                <Input
                                    type="number"
                                    value={dimensaoTemp.comprimento}
                                    onChange={(e) => setDimensaoTemp({...dimensaoTemp, comprimento: e.target.value})}
                                    className="h-10"
                                />
                            </div>
                        </div>
                        <div className="flex justify-end gap-2">
                            <Button size="sm" variant="outline" onClick={() => setEditandoEquipe(null)}>
                                Cancelar
                            </Button>
                            <Button size="sm" onClick={() => salvarDimensao(equipeSelecionada)}>
                                Salvar
                            </Button>
                        </div>
                    </div>
                </PopoverContent>
            </Popover>
        </div>
    );
}