import React, { useState } from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Pencil, X, Check, Package } from "lucide-react";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";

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
    const [editandoProduto, setEditandoProduto] = useState(null);
    const [dimensaoTemp, setDimensaoTemp] = useState({ espessura: '', largura: '', comprimento: '' });
    const [produtoTemp, setProdutoTemp] = useState({ qualidade: '', contrato: '' });
    const [marcandoMudanca, setMarcandoMudanca] = useState(null);
    const [equipesComMudanca, setEquipesComMudanca] = useState([]);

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

    const calcularTotalGeral = () => {
        return producao.reduce((acc, row) => acc + (row.total || 0), 0);
    };

    const getEquipeConfig = (numero) => {
        return equipes?.find(e => e.numero === numero) || { numero, dimensao: '', espessura_mm: 0, largura_mm: 0, comprimento_mm: 0 };
    };

    const calcularM3Equipe = (equipeNum) => {
        const config = getEquipeConfig(equipeNum);
        let totalM3 = 0;
        
        // Detectar segmentos de material baseado nas mudanças
        let materialAtual = config;
        let pecasSegmento = 0;
        
        producao.forEach((row, idx) => {
            const qtd = row[`equipe${equipeNum}`] || 0;
            
            // Verificar se há mudança de material nessa hora
            if (row.mudancasEquipes && row.mudancasEquipes[equipeNum]) {
                // Calcular o segmento anterior antes da mudança
                if (pecasSegmento > 0 && materialAtual.espessura_mm && materialAtual.largura_mm && materialAtual.comprimento_mm) {
                    const m3Segmento = pecasSegmento * (materialAtual.espessura_mm / 1000) * (materialAtual.largura_mm / 1000) * (materialAtual.comprimento_mm / 1000);
                    totalM3 += m3Segmento;
                }
                
                // Novo material a partir dessa hora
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
        
        // Calcular segmento final
        if (pecasSegmento > 0 && materialAtual.espessura_mm && materialAtual.largura_mm && materialAtual.comprimento_mm) {
            const m3Segmento = pecasSegmento * (materialAtual.espessura_mm / 1000) * (materialAtual.largura_mm / 1000) * (materialAtual.comprimento_mm / 1000);
            totalM3 += m3Segmento;
        }
        
        return totalM3;
    };

    const calcularTotalM3 = () => {
        return EQUIPES.reduce((acc, eq) => acc + calcularM3Equipe(eq), 0);
    };

    const calcularM3Hora = (horaIdx) => {
        let totalM3 = 0;
        EQUIPES.forEach(eq => {
            const qtd = producao[horaIdx]?.[`equipe${eq}`] || 0;
            
            if (qtd) {
                // Determinar qual material estava sendo usado nessa hora
                let materialAtual = getEquipeConfig(eq);
                
                // Verificar se há mudança marcada nessa hora - se sim, usar o material da mudança
                if (producao[horaIdx].mudancasEquipes && producao[horaIdx].mudancasEquipes[eq]) {
                    const mudanca = producao[horaIdx].mudancasEquipes[eq];
                    materialAtual = {
                        espessura_mm: mudanca.espessura,
                        largura_mm: parseInt(mudanca.dimensao.split('x')[1]) || 0,
                        comprimento_mm: parseInt(mudanca.dimensao.split('x')[2]) || 0
                    };
                } else {
                    // Verificar se houve mudança em alguma hora anterior (usar o material mais recente)
                    for (let i = horaIdx - 1; i >= 0; i--) {
                        if (producao[i].mudancasEquipes && producao[i].mudancasEquipes[eq]) {
                            const mudanca = producao[i].mudancasEquipes[eq];
                            materialAtual = {
                                espessura_mm: mudanca.espessura,
                                largura_mm: parseInt(mudanca.dimensao.split('x')[1]) || 0,
                                comprimento_mm: parseInt(mudanca.dimensao.split('x')[2]) || 0
                            };
                            break;
                        }
                    }
                }
                
                if (materialAtual.espessura_mm && materialAtual.largura_mm && materialAtual.comprimento_mm) {
                    const m3 = qtd * (materialAtual.espessura_mm / 1000) * (materialAtual.largura_mm / 1000) * (materialAtual.comprimento_mm / 1000);
                    totalM3 += m3;
                }
            }
        });
        return totalM3;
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

    const iniciarEdicaoProduto = (equipeNum) => {
        const config = getEquipeConfig(equipeNum);
        setProdutoTemp({
            qualidade: config.qualidade || '',
            contrato: config.contrato || ''
        });
        setEditandoProduto(equipeNum);
    };

    const salvarProduto = (equipeNum) => {
        const config = getEquipeConfig(equipeNum);
        onUpdateEquipe(equipeNum, {
            ...config,
            qualidade: produtoTemp.qualidade || '',
            contrato: produtoTemp.contrato || ''
        });
        setEditandoProduto(null);
    };

    const marcarMudancaMaterial = (horaIdx) => {
        setEquipesComMudanca([]);
        setMarcandoMudanca(horaIdx);
    };

    const salvarMudancaMaterial = (horaIdx) => {
        if (equipesComMudanca.length === 0) {
            setMarcandoMudanca(null);
            return;
        }

        const newProducao = [...producao];
        const mudancas = {};

        equipesComMudanca.forEach(eq => {
            const config = getEquipeConfig(eq);
            if (config.dimensao) {
                mudancas[eq] = {
                    espessura: config.espessura_mm,
                    dimensao: config.dimensao,
                    qualidade: config.qualidade || '',
                    contrato: config.contrato || ''
                };
            }
        });

        newProducao[horaIdx] = {
            ...newProducao[horaIdx],
            mudancasEquipes: mudancas
        };

        onUpdateProducao(newProducao);
        setMarcandoMudanca(null);
        setEquipesComMudanca([]);
    };

    return (
        <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
                <thead>
                    <tr className="bg-blue-50">
                        <th className="border border-slate-300 px-2 py-1 text-left font-medium text-slate-600 text-xs">
                            DIMENSÃO
                        </th>
                        {EQUIPES.map(eq => {
                            const config = getEquipeConfig(eq);
                            return (
                                <th key={eq} className="border border-slate-300 px-1 py-1 text-center min-w-[70px]">
                                    {readOnly ? (
                                        <div className="text-xs text-blue-700 font-normal">
                                            <div>{config.dimensao || '-'}</div>
                                        </div>
                                    ) : (
                                        <Popover open={editandoEquipe === eq} onOpenChange={(open) => !open && setEditandoEquipe(null)}>
                                            <PopoverTrigger asChild>
                                                <button
                                                    onClick={() => iniciarEdicao(eq)}
                                                    className="w-full text-xs text-blue-700 font-normal hover:bg-blue-100 rounded px-1 py-0.5 flex flex-col items-center justify-center"
                                                >
                                                    <div className="flex items-center gap-1">
                                                        {config.dimensao || <span className="text-slate-400">Definir</span>}
                                                        <Pencil className="w-3 h-3 text-slate-400" />
                                                    </div>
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
                        <th className="border border-slate-300 px-2 py-1 bg-slate-200"></th>
                    </tr>

                    <tr className="bg-amber-50">
                        <th className="border border-slate-300 px-2 py-1 text-left font-medium text-slate-600 text-xs">
                            PRODUTO
                        </th>
                        {EQUIPES.map(eq => {
                            const config = getEquipeConfig(eq);
                            return (
                                <th key={eq} className="border border-slate-300 px-1 py-1 text-center min-w-[70px]">
                                    {readOnly ? (
                                        <div className="text-[10px] text-slate-600">
                                            {config.qualidade && <div>{config.qualidade}</div>}
                                            {config.contrato && <div>{config.contrato}</div>}
                                            {!config.qualidade && !config.contrato && <span className="text-slate-400">-</span>}
                                        </div>
                                    ) : (
                                        <Popover open={editandoProduto === eq} onOpenChange={(open) => !open && setEditandoProduto(null)}>
                                            <PopoverTrigger asChild>
                                                <button
                                                    onClick={() => iniciarEdicaoProduto(eq)}
                                                    className="w-full text-[10px] text-slate-600 hover:bg-amber-100 rounded px-1 py-0.5"
                                                >
                                                    {config.qualidade || config.contrato ? (
                                                        <div className="flex flex-col items-center gap-0.5">
                                                            {config.qualidade && <div>{config.qualidade}</div>}
                                                            {config.contrato && <div>{config.contrato}</div>}
                                                            <Pencil className="w-3 h-3 text-slate-400" />
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center justify-center gap-1">
                                                            <span className="text-slate-400">Definir</span>
                                                            <Pencil className="w-3 h-3 text-slate-400" />
                                                        </div>
                                                    )}
                                                </button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-64 p-3">
                                                <div className="space-y-2">
                                                    <p className="font-medium text-sm">Produto Equipe {eq}</p>
                                                    <div className="space-y-2">
                                                        <div>
                                                            <label className="text-xs text-slate-600">Qualidade</label>
                                                            <Input
                                                                value={produtoTemp.qualidade}
                                                                onChange={(e) => setProdutoTemp({...produtoTemp, qualidade: e.target.value})}
                                                                placeholder="C+C, B+C..."
                                                                className="h-8 text-sm"
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="text-xs text-slate-600">Contrato</label>
                                                            <Input
                                                                value={produtoTemp.contrato}
                                                                onChange={(e) => setProdutoTemp({...produtoTemp, contrato: e.target.value})}
                                                                placeholder="Nº do contrato"
                                                                className="h-8 text-sm"
                                                            />
                                                        </div>
                                                    </div>
                                                    <div className="flex justify-end gap-2 pt-2">
                                                        <Button size="sm" variant="outline" onClick={() => setEditandoProduto(null)}>
                                                            <X className="w-3 h-3 mr-1" /> Cancelar
                                                        </Button>
                                                        <Button size="sm" onClick={() => salvarProduto(eq)} className="bg-blue-600 hover:bg-blue-700">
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
                        <th className="border border-slate-300 px-2 py-1 bg-slate-200"></th>
                    </tr>
                    
                    <tr className="bg-slate-100">
                        <th className="border border-slate-300 px-2 py-2 text-left font-semibold text-slate-700 min-w-[60px]">
                            HORA
                        </th>
                        {EQUIPES.map(eq => (
                            <th key={eq} className="border border-slate-300 px-1 py-2 text-center font-semibold text-slate-700 min-w-[50px]">
                                <div className="text-xs text-slate-500">Equipe</div>
                                <div>{eq}</div>
                            </th>
                        ))}
                        <th className="border border-slate-300 px-2 py-2 text-center font-semibold text-slate-700 bg-slate-200 min-w-[100px]">
                            Total
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {HORAS.map((hora, horaIdx) => {
                            const mudancasEquipes = producao[horaIdx]?.mudancasEquipes;

                            return (
                                <React.Fragment key={hora}>
                                    {mudancasEquipes && Object.keys(mudancasEquipes).length > 0 && (
                                        <tr className="bg-gradient-to-r from-orange-100 to-amber-100">
                                            <td className="border border-orange-300 px-2 py-2 font-bold text-orange-800 text-xs text-center">
                                                📐 MATERIAL
                                            </td>
                                            {EQUIPES.map(eq => {
                                                const mudanca = mudancasEquipes[eq];
                                                return (
                                                    <td key={eq} className="border border-orange-300 px-1 py-2 text-center">
                                                        {mudanca ? (
                                                            <div className="text-xs">
                                                                <div className="font-bold text-orange-800">{mudanca.dimensao}</div>
                                                                {(mudanca.contrato || mudanca.qualidade) && (
                                                                    <div className="text-slate-700 text-[10px] mt-0.5">
                                                                        {[mudanca.contrato, mudanca.qualidade].filter(Boolean).join(' ')}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <span className="text-slate-400">-</span>
                                                        )}
                                                    </td>
                                                );
                                            })}
                                            <td className="border border-orange-300 px-2 py-2 bg-orange-200"></td>
                                        </tr>
                                    )}
                                <tr className="hover:bg-slate-50 transition-colors">
                                    <td className="border border-slate-300 px-2 py-1 font-medium text-slate-700 bg-slate-50">
                                        <div className="flex items-center justify-between gap-2">
                                            <span>{hora}</span>
                                            {!readOnly && (
                                                <Popover open={marcandoMudanca === horaIdx} onOpenChange={(open) => !open && setMarcandoMudanca(null)}>
                                                    <PopoverTrigger asChild>
                                                        <button
                                                            onClick={() => marcarMudancaMaterial(horaIdx)}
                                                            className="text-orange-600 hover:text-orange-800 hover:bg-orange-50 rounded p-1"
                                                            title="Marcar mudança de material"
                                                        >
                                                            <Package className="w-3 h-3" />
                                                        </button>
                                                    </PopoverTrigger>
                                                    <PopoverContent className="w-80 p-3">
                                                        <div className="space-y-3">
                                                            <p className="font-medium text-sm">Mudança de Material às {hora}</p>
                                                            <p className="text-xs text-slate-500">Selecione as equipes que mudaram de material:</p>
                                                            <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                                                                {EQUIPES.map(eq => (
                                                                    <div key={eq} className="flex items-center gap-2">
                                                                        <Checkbox
                                                                            checked={equipesComMudanca.includes(eq)}
                                                                            onCheckedChange={(checked) => {
                                                                                if (checked) {
                                                                                    setEquipesComMudanca([...equipesComMudanca, eq]);
                                                                                } else {
                                                                                    setEquipesComMudanca(equipesComMudanca.filter(e => e !== eq));
                                                                                }
                                                                            }}
                                                                        />
                                                                        <label className="text-sm">Equipe {eq}</label>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                            <div className="flex justify-end gap-2 pt-2">
                                                                <Button size="sm" variant="outline" onClick={() => setMarcandoMudanca(null)}>
                                                                    <X className="w-3 h-3 mr-1" /> Cancelar
                                                                </Button>
                                                                <Button 
                                                                    size="sm" 
                                                                    onClick={() => salvarMudancaMaterial(horaIdx)} 
                                                                    className="bg-orange-600 hover:bg-orange-700"
                                                                    disabled={equipesComMudanca.length === 0}
                                                                >
                                                                    <Check className="w-3 h-3 mr-1" /> Salvar
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    </PopoverContent>
                                                </Popover>
                                            )}
                                        </div>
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
                                                    className="w-full h-9 text-center border-0 rounded-none focus:ring-2 focus:ring-blue-500 focus:z-10"
                                                    readOnly={readOnly}
                                                    min="0"
                                                />
                                            </td>
                                        );
                                    })}
                                    <td className="border border-slate-300 px-3 py-1 text-center font-semibold bg-slate-100 min-w-[100px]">
                                        <div className="text-slate-800">{producao[horaIdx]?.total || 0} pç</div>
                                        <div className="text-xs text-green-700 font-normal">
                                            {calcularM3Hora(horaIdx).toFixed(3)} m³
                                        </div>
                                    </td>
                                </tr>
                            </React.Fragment>
                        );
                    })}
                    
                    <tr className="bg-slate-200 font-bold">
                        <td className="border border-slate-300 px-2 py-2 text-slate-800">TOTAL:</td>
                        {EQUIPES.map(eq => (
                            <td key={eq} className="border border-slate-300 px-1 py-2 text-center text-slate-800">
                                {calcularTotalEquipe(`equipe${eq}`)}
                            </td>
                        ))}
                        <td className="border border-slate-300 px-2 py-2 text-center bg-blue-600 text-white">
                            {calcularTotalGeral()}
                        </td>
                    </tr>
                    
                    <tr className="bg-green-100 font-bold">
                        <td className="border border-slate-300 px-2 py-2 text-green-800">TOTAL M³:</td>
                        {EQUIPES.map(eq => (
                            <td key={eq} className="border border-slate-300 px-1 py-2 text-center text-green-800 text-xs">
                                {totalM3Fixo ? (totalM3Fixo.porEquipe?.[eq]?.toFixed(3) || '0.000') : calcularM3Equipe(eq).toFixed(3)}
                            </td>
                        ))}
                        <td className="border border-slate-300 px-2 py-2 text-center bg-green-600 text-white">
                            {totalM3Fixo ? (totalM3Fixo.total?.toFixed(3) || '0.000') : calcularTotalM3().toFixed(3)}
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    );
}