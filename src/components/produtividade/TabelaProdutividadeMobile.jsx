import React, { useState } from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
    const [editandoMudancaHora, setEditandoMudancaHora] = useState(null);
    const [mudancaTemp, setMudancaTemp] = useState(null);
    const [anteriorTemp, setAnteriorTemp] = useState(null);

    // Editar material já marcado (corrige descrição sem desfazer mescla)
    const abrirEdicaoMudanca = (horaIdx) => {
        const mudanca = producao[horaIdx]?.mudancasEquipes?.[equipeSelecionada];
        if (!mudanca) return;
        const [esp, larg, comp] = (mudanca.dimensao || '').split('x');
        setMudancaTemp({ espessura: esp ?? '', largura: larg ?? '', comprimento: comp ?? '', qualidade: mudanca.qualidade || '', contrato: mudanca.contrato || '' });
        const ant = mudanca.materialAnterior;
        if (ant) {
            const [ae, al, ac] = (ant.dimensao || '').split('x');
            setAnteriorTemp({ espessura: ae ?? '', largura: al ?? '', comprimento: ac ?? '', qualidade: ant.qualidade || '', contrato: ant.contrato || '' });
        } else {
            setAnteriorTemp(null);
        }
        setEditandoMudancaHora(horaIdx);
    };

    const salvarEdicaoMudanca = () => {
        const horaIdx = editandoMudancaHora;
        const mudancaAtual = producao[horaIdx]?.mudancasEquipes?.[equipeSelecionada];
        if (!mudancaAtual) return;
        const novaMudanca = {
            ...mudancaAtual,
            espessura: Number(mudancaTemp.espessura) || 0,
            dimensao: `${mudancaTemp.espessura || 0}x${mudancaTemp.largura || 0}x${mudancaTemp.comprimento || 0}`,
            qualidade: mudancaTemp.qualidade || '',
            contrato: mudancaTemp.contrato || ''
        };
        if (anteriorTemp) {
            novaMudanca.materialAnterior = {
                ...(mudancaAtual.materialAnterior || {}),
                espessura: Number(anteriorTemp.espessura) || 0,
                dimensao: `${anteriorTemp.espessura || 0}x${anteriorTemp.largura || 0}x${anteriorTemp.comprimento || 0}`,
                qualidade: anteriorTemp.qualidade || '',
                contrato: anteriorTemp.contrato || ''
            };
        }
        const newProducao = producao.map((row, idx) =>
            idx === horaIdx
                ? { ...row, mudancasEquipes: { ...row.mudancasEquipes, [equipeSelecionada]: novaMudanca } }
                : row
        );
        onUpdateProducao(newProducao);
        setEditandoMudancaHora(null);
    };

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
                                                <span className="flex-1">Mudança: {mudanca.dimensao}</span>
                                                {!readOnly && (
                                                    <button onClick={() => abrirEdicaoMudanca(horaIdx)} className="text-orange-600 hover:text-orange-800 p-1" title="Editar material">
                                                        <Pencil className="w-3 h-3" />
                                                    </button>
                                                )}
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

            {/* Dialog Editar Material da Mudança */}
            <Dialog open={editandoMudancaHora !== null} onOpenChange={(open) => !open && setEditandoMudancaHora(null)}>
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle className="text-base">Editar Material — Equipe {equipeSelecionada} às {HORAS[editandoMudancaHora] || ''}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3">
                        <div className="grid grid-cols-3 gap-2">
                            <div>
                                <label className="text-xs text-slate-600">Espessura (mm)</label>
                                <Input type="number" value={mudancaTemp?.espessura ?? ''} onChange={(e) => setMudancaTemp({ ...mudancaTemp, espessura: e.target.value })} />
                            </div>
                            <div>
                                <label className="text-xs text-slate-600">Largura (mm)</label>
                                <Input type="number" value={mudancaTemp?.largura ?? ''} onChange={(e) => setMudancaTemp({ ...mudancaTemp, largura: e.target.value })} />
                            </div>
                            <div>
                                <label className="text-xs text-slate-600">Comprimento (mm)</label>
                                <Input type="number" value={mudancaTemp?.comprimento ?? ''} onChange={(e) => setMudancaTemp({ ...mudancaTemp, comprimento: e.target.value })} />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className="text-xs text-slate-600">Contrato</label>
                                <Input value={mudancaTemp?.contrato ?? ''} onChange={(e) => setMudancaTemp({ ...mudancaTemp, contrato: e.target.value })} />
                            </div>
                            <div>
                                <label className="text-xs text-slate-600">Qualidade</label>
                                <Input value={mudancaTemp?.qualidade ?? ''} onChange={(e) => setMudancaTemp({ ...mudancaTemp, qualidade: e.target.value })} />
                            </div>
                        </div>
                        {anteriorTemp && (
                            <div className="border-t border-slate-200 pt-2">
                                <p className="text-xs font-semibold text-slate-600 mb-1.5">Material anterior (antes da mudança)</p>
                                <div className="grid grid-cols-3 gap-2">
                                    <div>
                                        <label className="text-[10px] text-slate-500">Espessura</label>
                                        <Input type="number" value={anteriorTemp.espessura} onChange={(e) => setAnteriorTemp({ ...anteriorTemp, espessura: e.target.value })} />
                                    </div>
                                    <div>
                                        <label className="text-[10px] text-slate-500">Largura</label>
                                        <Input type="number" value={anteriorTemp.largura} onChange={(e) => setAnteriorTemp({ ...anteriorTemp, largura: e.target.value })} />
                                    </div>
                                    <div>
                                        <label className="text-[10px] text-slate-500">Comprimento</label>
                                        <Input type="number" value={anteriorTemp.comprimento} onChange={(e) => setAnteriorTemp({ ...anteriorTemp, comprimento: e.target.value })} />
                                    </div>
                                </div>
                            </div>
                        )}
                        <div className="flex justify-end gap-2">
                            <Button size="sm" variant="outline" onClick={() => setEditandoMudancaHora(null)}>Cancelar</Button>
                            <Button size="sm" className="bg-orange-600 hover:bg-orange-700" onClick={salvarEdicaoMudanca}>Salvar</Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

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