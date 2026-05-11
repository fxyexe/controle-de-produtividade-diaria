import React, { useState, useEffect } from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { addHours, format, parseISO, getDay, differenceInMinutes } from "date-fns";
import { ptBR } from "date-fns/locale";
import SeletorComposicao from './SeletorComposicao';
import { COMPOSICOES_EXPORTACAO, getTipoLamina } from './ComposicoesCompensado';
import TabelasLaminas from './TabelasLaminas';

export default function ControlePedidos({ pedidos = [], onUpdatePedidos, producao, equipes, dataFolha }) {
    // Detectar automaticamente materiais únicos das equipes E das mudanças
    const detectarMateriais = () => {
        const materiaisUnicos = new Map();
        
        // Materiais das equipes
        equipes.forEach(eq => {
            if (eq.espessura_mm && eq.dimensao) {
                const chave = `${eq.espessura_mm}x${eq.dimensao}_${eq.contrato || ''}_${eq.qualidade || ''}`;
                
                if (!materiaisUnicos.has(chave)) {
                    materiaisUnicos.set(chave, {
                        espessura: eq.espessura_mm,
                        dimensao: eq.dimensao,
                        qualidade: eq.qualidade || '',
                        contrato: eq.contrato || '',
                        camadas: eq.camadas || null
                    });
                }
            }
        });
        
        // Materiais das mudanças marcadas
        producao.forEach(row => {
            if (row.mudancasEquipes) {
                Object.values(row.mudancasEquipes).forEach(mudanca => {
                    if (mudanca.espessura && mudanca.dimensao) {
                        const chave = `${mudanca.espessura}x${mudanca.dimensao}_${mudanca.contrato || ''}_${mudanca.qualidade || ''}`;
                        
                        if (!materiaisUnicos.has(chave)) {
                            materiaisUnicos.set(chave, {
                                espessura: mudanca.espessura,
                                dimensao: mudanca.dimensao,
                                qualidade: mudanca.qualidade || '',
                                contrato: mudanca.contrato || ''
                            });
                        }
                    }
                });
            }
        });
        
        return Array.from(materiaisUnicos.values());
    };

    // Calcular quanto foi produzido de cada material (considerando mudanças)
    const calcularProduzido = (material) => {
        let totalProduzido = 0;
        
        equipes.forEach(eq => {
            let materialAtual = {
                espessura: eq.espessura_mm,
                dimensao: eq.dimensao,
                qualidade: eq.qualidade || '',
                contrato: eq.contrato || ''
            };
            
            producao.forEach(row => {
                // Verificar se há mudança nesta hora
                if (row.mudancasEquipes && row.mudancasEquipes[eq.numero]) {
                    const mudanca = row.mudancasEquipes[eq.numero];
                    materialAtual = {
                        espessura: mudanca.espessura,
                        dimensao: mudanca.dimensao,
                        qualidade: mudanca.qualidade || '',
                        contrato: mudanca.contrato || ''
                    };
                }
                
                // Verificar se o material atual corresponde ao material buscado
                const matchDimensao = materialAtual.espessura === material.espessura && materialAtual.dimensao === material.dimensao;
                const matchQualidade = materialAtual.qualidade === material.qualidade || (!materialAtual.qualidade && !material.qualidade);
                const matchContrato = materialAtual.contrato === material.contrato || (!materialAtual.contrato && !material.contrato);
                
                if (matchDimensao && matchQualidade && matchContrato) {
                    const qtd = row[`equipe${eq.numero}`] || 0;
                    totalProduzido += qtd;
                }
            });
        });
        
        return totalProduzido;
    };

    const getPedidoParaMaterial = (material) => {
        return pedidos.find(p => 
            p.espessura === material.espessura &&
            p.dimensao === material.dimensao &&
            p.qualidade === material.qualidade &&
            p.contrato === material.contrato
        );
    };

    const atualizarTotalPedido = (material, totalPedido) => {
        const pedidoExistente = getPedidoParaMaterial(material);
        
        if (pedidoExistente) {
            const novosPedidos = pedidos.map(p => 
                p === pedidoExistente ? { ...p, total_pedido: parseInt(totalPedido) || 0 } : p
            );
            onUpdatePedidos(novosPedidos);
        } else {
            const novoPedido = {
                id: Date.now(),
                espessura: material.espessura,
                dimensao: material.dimensao,
                qualidade: material.qualidade,
                contrato: material.contrato,
                total_pedido: parseInt(totalPedido) || 0,
                composicao_id: null
            };
            onUpdatePedidos([...pedidos, novoPedido]);
        }
    };

    const atualizarComposicao = (material, composicaoId) => {
        const pedidoExistente = getPedidoParaMaterial(material);
        if (pedidoExistente) {
            const novosPedidos = pedidos.map(p =>
                p === pedidoExistente ? { ...p, composicao_id: composicaoId, composicao_em_branco: null } : p
            );
            onUpdatePedidos(novosPedidos);
        } else {
            const novoPedido = {
                id: Date.now(),
                espessura: material.espessura,
                dimensao: material.dimensao,
                qualidade: material.qualidade,
                contrato: material.contrato,
                total_pedido: 0,
                composicao_id: composicaoId,
                composicao_em_branco: null
            };
            onUpdatePedidos([...pedidos, novoPedido]);
        }
    };

    const atualizarComposicaoEmBranco = (material, dadosEmBranco) => {
        const pedidoExistente = getPedidoParaMaterial(material);
        if (pedidoExistente) {
            const novosPedidos = pedidos.map(p =>
                p === pedidoExistente ? { ...p, composicao_id: null, composicao_em_branco: dadosEmBranco } : p
            );
            onUpdatePedidos(novosPedidos);
        } else {
            const novoPedido = {
                id: Date.now(),
                espessura: material.espessura,
                dimensao: material.dimensao,
                qualidade: material.qualidade,
                contrato: material.contrato,
                total_pedido: 0,
                composicao_id: null,
                composicao_em_branco: dadosEmBranco
            };
            onUpdatePedidos([...pedidos, novoPedido]);
        }
    };

    const calcularProduzidoPorHora = (material, totalPedido) => {
        const resultado = [];
        let acumulado = 0;
        
        // Rastrear material de cada equipe ao longo do tempo
        const materialPorEquipe = {};
        equipes.forEach(eq => {
            materialPorEquipe[eq.numero] = {
                espessura: eq.espessura_mm,
                dimensao: eq.dimensao,
                qualidade: eq.qualidade || '',
                contrato: eq.contrato || ''
            };
        });
        
        producao.forEach((row) => {
            let produzidoNaHora = 0;
            
            equipes.forEach(eq => {
                // Atualizar material se houver mudança
                if (row.mudancasEquipes && row.mudancasEquipes[eq.numero]) {
                    const mudanca = row.mudancasEquipes[eq.numero];
                    materialPorEquipe[eq.numero] = {
                        espessura: mudanca.espessura,
                        dimensao: mudanca.dimensao,
                        qualidade: mudanca.qualidade || '',
                        contrato: mudanca.contrato || ''
                    };
                }
                
                const materialAtual = materialPorEquipe[eq.numero];
                const matchDimensao = materialAtual.espessura === material.espessura && materialAtual.dimensao === material.dimensao;
                const matchQualidade = materialAtual.qualidade === material.qualidade || (!materialAtual.qualidade && !material.qualidade);
                const matchContrato = materialAtual.contrato === material.contrato || (!materialAtual.contrato && !material.contrato);
                
                if (matchDimensao && matchQualidade && matchContrato) {
                    const qtd = row[`equipe${eq.numero}`] || 0;
                    produzidoNaHora += qtd;
                }
            });
            
            acumulado += produzidoNaHora;
            const faltante = totalPedido - acumulado;
            
            resultado.push({
                hora: row.hora,
                produzido: produzidoNaHora,
                acumulado: acumulado,
                faltante: Math.max(0, faltante)
            });
        });
        
        return resultado;
    };

    const materiaisDetectados = detectarMateriais();

    return (
        <div className="mt-6 bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <div className="mb-4">
                <h3 className="text-lg font-bold text-slate-800">📋 Controle de Pedidos</h3>
                <p className="text-xs text-slate-500 mt-1">Configure os materiais nas equipes acima e informe o total do pedido abaixo</p>
            </div>

            <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${Math.min(materiaisDetectados.length, 3)}, minmax(0, 1fr))` }}>
                {materiaisDetectados.map((material, idx) => {
                    const pedido = getPedidoParaMaterial(material);
                    const totalPedido = pedido?.total_pedido || 0;
                    const produzidoTotal = calcularProduzido(material);
                    const faltante = Math.max(0, totalPedido - produzidoTotal);
                    const porcentagem = totalPedido > 0 ? ((produzidoTotal / totalPedido) * 100).toFixed(1) : 0;
                    const detalhePorHora = totalPedido > 0 ? calcularProduzidoPorHora(material, totalPedido) : [];

                    // Detectar o horário que começou a exceder
                    const horarioExcedido = detalhePorHora.find(linha => linha.acumulado > totalPedido)?.hora;

                    // Calcular previsão de conclusão
                    const horasComProducao = detalhePorHora.filter(linha => linha.produzido > 0);
                    const mediaPorHora = horasComProducao.length > 0 
                        ? horasComProducao.reduce((acc, linha) => acc + linha.produzido, 0) / horasComProducao.length 
                        : 0;

                    let previsaoConclusao = null;
                    let dataHoraConclusao = null;
                    let turnoPrevisao = null;
                    let horasExtras = 0;

                    if (totalPedido > 0 && faltante > 0 && mediaPorHora > 0 && dataFolha) {
                        const horasFaltantes = Math.ceil(faltante / mediaPorHora);
                        const ultimaHoraProducao = horasComProducao.length > 0 ? horasComProducao[horasComProducao.length - 1].hora : null;

                        if (ultimaHoraProducao) {
                            // Criar data/hora base a partir da data da folha e última hora de produção
                            const [h, m] = ultimaHoraProducao.split(':').map(Number);
                            const dataBase = new Date(dataFolha + 'T' + ultimaHoraProducao);

                            // Adicionar as horas faltantes
                            dataHoraConclusao = addHours(dataBase, horasFaltantes);
                            previsaoConclusao = format(dataHoraConclusao, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });

                            // Detectar dia da semana (0=domingo, 1=segunda, 5=sexta, 6=sábado)
                            const diaSemana = getDay(parseISO(dataFolha));
                            const isSexta = diaSemana === 5;

                            // Definir horários de fim de turno
                            const fimTurnoDia = isSexta ? 16 : 17;
                            const fimTurnoNoite = isSexta ? 0.63 : 2.63; // 00:38 ou 02:38

                            // Determinar turno de conclusão
                            const horaConclusao = dataHoraConclusao.getHours() + (dataHoraConclusao.getMinutes() / 60);

                            if (horaConclusao >= 7 && horaConclusao < fimTurnoDia) {
                                turnoPrevisao = 'Dia';
                                // Verificar horas extras
                                if (horaConclusao > fimTurnoDia) {
                                    const fimTurnoDiaDate = new Date(dataFolha + `T${fimTurnoDia}:00:00`);
                                    horasExtras = differenceInMinutes(dataHoraConclusao, fimTurnoDiaDate) / 60;
                                }
                            } else if (horaConclusao >= fimTurnoDia || horaConclusao < fimTurnoNoite) {
                                turnoPrevisao = 'Noite';
                                // Verificar horas extras (noite vai até 02:38 ou 00:38)
                                const horaLimite = isSexta ? 0.63 : 2.63;
                                if (horaConclusao > horaLimite && horaConclusao < 7) {
                                    const [limiteH, limiteM] = isSexta ? [0, 38] : [2, 38];
                                    let fimTurnoNoiteDate = new Date(dataFolha + `T${String(limiteH).padStart(2, '0')}:${limiteM}:00`);
                                    if (limiteH < 7) fimTurnoNoiteDate = addHours(fimTurnoNoiteDate, 24); // próximo dia
                                    horasExtras = differenceInMinutes(dataHoraConclusao, fimTurnoNoiteDate) / 60;
                                }
                            }

                            horasExtras = Math.max(0, horasExtras);
                        }
                    }

                    return (
                        <div key={idx} className="border border-slate-300 rounded-lg overflow-hidden">
                            {/* Cabeçalho do Material */}
                            <div className="bg-gradient-to-r from-blue-50 to-slate-50 p-3 border-b border-slate-300">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <h4 className="font-bold text-slate-800">
                                            {material.dimensao}
                                        </h4>
                                        <div className="text-xs text-slate-600 mt-1">
                                            {material.qualidade && <div>{material.qualidade}</div>}
                                            {material.contrato && <div>Contrato: {material.contrato}</div>}
                                        </div>
                                    </div>
                                    {/* Badge da composição selecionada */}
                                    {pedido?.composicao_id && (() => {
                                        const comp = COMPOSICOES_EXPORTACAO.find(c => c.id === pedido.composicao_id);
                                        return comp ? (
                                            <span className="text-[10px] bg-indigo-100 text-indigo-700 border border-indigo-300 rounded px-2 py-0.5 font-semibold">
                                                🧱 {comp.label}
                                            </span>
                                        ) : null;
                                    })()}
                                    {pedido?.composicao_em_branco && (
                                        <span className="text-[10px] bg-orange-100 text-orange-700 border border-orange-300 rounded px-2 py-0.5 font-semibold">
                                            ✏️ Em Branco ({pedido.composicao_em_branco.numCamadas}C)
                                        </span>
                                    )}
                                </div>
                                {totalPedido > 0 && produzidoTotal > totalPedido && (
                                    <div className="bg-red-100 border border-red-300 rounded px-2 py-1 mt-2">
                                        <p className="text-xs font-semibold text-red-700">⚠️ QUANTIDADE ULTRAPASSADA</p>
                                        <p className="text-[10px] text-red-600 mt-0.5">+{produzidoTotal - totalPedido} peças excedentes</p>
                                        {horarioExcedido && (
                                            <p className="text-[10px] text-red-600">Excedeu às {horarioExcedido}</p>
                                        )}
                                    </div>
                                )}
                                
                                {/* Resumo Compacto */}
                                <div className="grid grid-cols-2 gap-2 mt-3">
                                    <div className="bg-white rounded p-2 border-2 border-blue-300">
                                        <p className="text-[10px] text-slate-500 font-semibold">Total Pedido</p>
                                        <Input
                                            type="number"
                                            value={totalPedido || ''}
                                            onChange={(e) => atualizarTotalPedido(material, e.target.value)}
                                            placeholder="0"
                                            className="h-7 text-base font-bold text-blue-600 border-none p-0 mt-1"
                                        />
                                    </div>
                                    <div className="bg-white rounded p-2 border border-slate-200">
                                        <p className="text-[10px] text-slate-500">Produzido</p>
                                        <p className="text-base font-bold text-green-600 mt-1">{produzidoTotal}</p>
                                    </div>
                                    <div className="bg-white rounded p-2 border border-slate-200">
                                        <p className="text-[10px] text-slate-500">Restante</p>
                                        <p className="text-base font-bold text-orange-600 mt-1">{faltante}</p>
                                    </div>
                                    <div className="bg-white rounded p-2 border border-slate-200">
                                        <p className="text-[10px] text-slate-500">Progresso</p>
                                        <p className="text-base font-bold text-purple-600 mt-1">{porcentagem}%</p>
                                    </div>
                                </div>

                                {/* Seletor de Composição */}
                                <div className="mt-3 border-t border-slate-200 pt-3">
                                    <p className="text-[10px] font-bold text-slate-600 mb-1 uppercase tracking-wide">🧱 Composição de Lâminas</p>
                                    <SeletorComposicao
                                           composicaoId={pedido?.composicao_id || null}
                                           composicaoEmBranco={pedido?.composicao_em_branco || null}
                                           onSelect={(compId) => atualizarComposicao(material, compId)}
                                           onSelectEmBranco={(dados) => atualizarComposicaoEmBranco(material, dados)}
                                           espessura={material.espessura}
                                           camadas={material.camadas}
                                       />
                                </div>

                                {/* Tabelas de Lâminas */}
                                {(() => {
                                    // Montar lista de lâminas da composição selecionada
                                    let laminasComp = null;
                                    if (pedido?.composicao_id) {
                                        const comp = COMPOSICOES_EXPORTACAO.find(c => c.id === pedido.composicao_id);
                                        if (comp) laminasComp = comp.laminas.map((mm, i) => ({ mm, tipo: getTipoLamina(i, comp.laminas.length) }));
                                    } else if (pedido?.composicao_em_branco?.laminas) {
                                        laminasComp = pedido.composicao_em_branco.laminas;
                                    }

                                    if (!laminasComp || totalPedido === 0) return null;

                                    // Contar quantas vezes cada tipo aparece
                                    const contagemPorTipo = { CAPA: 0, M_COLA: 0, M_SECO: 0 };
                                    laminasComp.forEach(l => { if (contagemPorTipo[l.tipo] !== undefined) contagemPorTipo[l.tipo]++; });

                                    const base = totalPedido / 0.9;
                                    const faltanteBase = faltante / 0.9;

                                    const tiposConfig = [
                                        { tipo: 'CAPA',   label: 'CAPA',   bg: 'bg-green-500', text: 'text-white' },
                                        { tipo: 'M_COLA', label: 'M.COLA', bg: 'bg-blue-500',  text: 'text-white' },
                                        { tipo: 'M_SECO', label: 'M.SECO', bg: 'bg-red-500',   text: 'text-white' },
                                    ].filter(t => contagemPorTipo[t.tipo] > 0);

                                    return (
                                        <div className="mt-3 border-t border-slate-200 pt-3">
                                            <div className="flex gap-3">
                                                {/* Tabela 1: Total do Pedido */}
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-[10px] font-bold text-slate-600 uppercase tracking-wide mb-1.5 text-center">📦 Lâminas para o Pedido Total</p>
                                                    <table className="w-full text-xs rounded overflow-hidden border border-slate-200">
                                                        <thead>
                                                            <tr className="bg-slate-100">
                                                                <th className="px-2 py-1 text-left font-bold text-slate-600">Tipo</th>
                                                                <th className="px-2 py-1 text-center font-bold text-slate-600">Qtd</th>
                                                                <th className="px-2 py-1 text-center font-bold text-slate-600">Pcs</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {tiposConfig.map(t => (
                                                                <tr key={t.tipo} className="border-t border-slate-100">
                                                                    <td className="px-2 py-1">
                                                                        <span className={`${t.bg} ${t.text} text-[9px] font-bold px-1.5 py-0.5 rounded`}>{t.label}</span>
                                                                    </td>
                                                                    <td className="px-2 py-1 text-center text-slate-500 font-semibold text-[10px]">×{contagemPorTipo[t.tipo]}</td>
                                                                    <td className="px-2 py-1 text-center font-bold text-slate-800">
                                                                        {Math.ceil(base * contagemPorTipo[t.tipo])}
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>

                                                {/* Tabela 2: Falta para Fechar */}
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-[10px] font-bold text-orange-600 uppercase tracking-wide mb-1.5 text-center">⏳ Lâminas p/ Fechar o Saldo</p>
                                                    <table className="w-full text-xs rounded overflow-hidden border border-orange-200">
                                                        <thead>
                                                            <tr className="bg-orange-50">
                                                                <th className="px-2 py-1 text-left font-bold text-orange-700">Tipo</th>
                                                                <th className="px-2 py-1 text-center font-bold text-orange-700">Qtd</th>
                                                                <th className="px-2 py-1 text-center font-bold text-orange-700">Pcs</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {tiposConfig.map(t => (
                                                                <tr key={t.tipo} className="border-t border-orange-100">
                                                                    <td className="px-2 py-1">
                                                                        <span className={`${t.bg} ${t.text} text-[9px] font-bold px-1.5 py-0.5 rounded`}>{t.label}</span>
                                                                    </td>
                                                                    <td className="px-2 py-1 text-center text-orange-400 font-semibold text-[10px]">×{contagemPorTipo[t.tipo]}</td>
                                                                    <td className="px-2 py-1 text-center font-bold text-orange-700">
                                                                        {faltante > 0 ? Math.ceil(faltanteBase * contagemPorTipo[t.tipo]) : <span className="text-green-600">✓</span>}
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                    {faltante === 0 && (
                                                        <p className="text-[10px] text-green-600 font-bold text-center mt-1">Pedido concluído!</p>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })()}

                                {/* Barra de Progresso */}
                                {totalPedido > 0 && (
                                    <div className="mt-2 bg-slate-200 rounded-full h-2 overflow-hidden">
                                        <div 
                                            className="bg-gradient-to-r from-green-500 to-green-600 h-full transition-all duration-300"
                                            style={{ width: `${Math.min(100, porcentagem)}%` }}
                                        />
                                    </div>
                                )}

                                {/* Previsão de Conclusão */}
                                {previsaoConclusao && faltante > 0 && (
                                    <div className="mt-2 bg-blue-50 border border-blue-200 rounded-lg p-2">
                                        <p className="text-[10px] text-blue-600 font-semibold">
                                            📊 Produção média: {mediaPorHora.toFixed(0)} peças/hora
                                        </p>
                                        <p className="text-xs text-blue-700 font-bold mt-1">
                                            ⏰ Previsão de conclusão: {previsaoConclusao}
                                        </p>
                                        {turnoPrevisao && (
                                            <p className="text-xs text-blue-600 font-semibold mt-1">
                                                🌓 Turno: {turnoPrevisao}
                                            </p>
                                        )}
                                        {horasExtras > 0 && (
                                            <p className="text-xs text-orange-600 font-bold mt-1">
                                                ⚠️ Hora extra necessária: {horasExtras.toFixed(1)}h
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Tabela por Hora - Compacta */}
                            {totalPedido > 0 && (
                                <div className="p-2 max-h-64 overflow-y-auto">
                                    <table className="w-full text-xs">
                                        <thead className="sticky top-0 bg-slate-100">
                                            <tr className="border-b border-slate-300">
                                                <th className="px-2 py-1 text-left font-semibold text-slate-700">Hora</th>
                                                <th className="px-2 py-1 text-center font-semibold text-slate-700">Prod.</th>
                                                <th className="px-2 py-1 text-center font-semibold text-slate-700">Total</th>
                                                <th className="px-2 py-1 text-center font-semibold text-slate-700">Restante</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {detalhePorHora.map((linha, idx) => (
                                                <tr key={idx} className="border-b border-slate-200 hover:bg-slate-50">
                                                    <td className="px-2 py-1 font-medium text-slate-700 bg-slate-50">{linha.hora}</td>
                                                    <td className="px-2 py-1 text-center text-blue-600 font-semibold">
                                                        {linha.produzido > 0 ? linha.produzido : '-'}
                                                    </td>
                                                    <td className="px-2 py-1 text-center text-green-600 font-semibold">
                                                        {linha.acumulado}
                                                    </td>
                                                    <td className="px-2 py-1 text-center text-orange-600 font-semibold">
                                                        {linha.faltante}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    );
                })}

                {materiaisDetectados.length === 0 && (
                    <div className="col-span-full text-center py-8 text-slate-500">
                        <p>Configure as dimensões e produtos das equipes acima para ver o controle de pedidos.</p>
                    </div>
                )}
            </div>
        </div>
    );
}