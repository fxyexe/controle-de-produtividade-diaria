import React, { useState, useEffect } from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";

export default function ControlePedidos({ pedidos = [], onUpdatePedidos, producao, equipes }) {
    // Detectar automaticamente materiais únicos das equipes
    const detectarMateriais = () => {
        const materiaisUnicos = new Map();
        
        equipes.forEach(eq => {
            if (eq.espessura_mm && eq.dimensao) {
                const chave = `${eq.espessura_mm}x${eq.dimensao}_${eq.contrato || ''}_${eq.qualidade || ''}`;
                
                if (!materiaisUnicos.has(chave)) {
                    materiaisUnicos.set(chave, {
                        espessura: eq.espessura_mm,
                        dimensao: eq.dimensao,
                        qualidade: eq.qualidade || '',
                        contrato: eq.contrato || ''
                    });
                }
            }
        });
        
        return Array.from(materiaisUnicos.values());
    };

    // Calcular quanto foi produzido de cada material
    const calcularProduzido = (material) => {
        let totalProduzido = 0;
        
        equipes.forEach(eq => {
            const matchDimensao = eq.espessura_mm === material.espessura && eq.dimensao === material.dimensao;
            const matchQualidade = eq.qualidade === material.qualidade || (!eq.qualidade && !material.qualidade);
            const matchContrato = eq.contrato === material.contrato || (!eq.contrato && !material.contrato);
            
            if (matchDimensao && matchQualidade && matchContrato) {
                producao.forEach(row => {
                    const qtd = row[`equipe${eq.numero}`] || 0;
                    totalProduzido += qtd;
                });
            }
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
                total_pedido: parseInt(totalPedido) || 0
            };
            onUpdatePedidos([...pedidos, novoPedido]);
        }
    };

    const calcularProduzidoPorHora = (material, totalPedido) => {
        const resultado = [];
        let acumulado = 0;
        
        producao.forEach((row, idx) => {
            let produzidoNaHora = 0;
            
            equipes.forEach(eq => {
                const matchDimensao = eq.espessura_mm === material.espessura && eq.dimensao === material.dimensao;
                const matchQualidade = eq.qualidade === material.qualidade || (!eq.qualidade && !material.qualidade);
                const matchContrato = eq.contrato === material.contrato || (!eq.contrato && !material.contrato);
                
                if (matchDimensao && matchQualidade && matchContrato) {
                    const qtd = row[`equipe${eq.numero}`] || 0;
                    produzidoNaHora += qtd;
                }
            });
            
            acumulado += produzidoNaHora;
            const faltante = totalPedido - acumulado;
            
            if (produzidoNaHora > 0 || idx === 0) {
                resultado.push({
                    hora: row.hora,
                    produzido: produzidoNaHora,
                    acumulado: acumulado,
                    faltante: Math.max(0, faltante)
                });
            }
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

            <div className="space-y-6">
                {materiaisDetectados.map((material, idx) => {
                    const pedido = getPedidoParaMaterial(material);
                    const totalPedido = pedido?.total_pedido || 0;
                    const produzidoTotal = calcularProduzido(material);
                    const faltante = Math.max(0, totalPedido - produzidoTotal);
                    const porcentagem = totalPedido > 0 ? ((produzidoTotal / totalPedido) * 100).toFixed(1) : 0;
                    const detalhePorHora = totalPedido > 0 ? calcularProduzidoPorHora(material, totalPedido) : [];

                    return (
                        <div key={idx} className="border border-slate-300 rounded-lg overflow-hidden">
                            {/* Cabeçalho do Material */}
                            <div className="bg-gradient-to-r from-blue-50 to-slate-50 p-4 border-b border-slate-300">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <h4 className="font-bold text-slate-800 text-lg">
                                            {material.espessura}x{material.dimensao}
                                        </h4>
                                        <div className="flex gap-4 mt-1 text-sm text-slate-600">
                                            {material.qualidade && <span>Qualidade: {material.qualidade}</span>}
                                            {material.contrato && <span>Contrato: {material.contrato}</span>}
                                        </div>
                                    </div>
                                </div>
                                
                                {/* Input Total Pedido + Resumo */}
                                <div className="grid grid-cols-4 gap-3 mt-4">
                                    <div className="bg-white rounded-lg p-3 border-2 border-blue-300">
                                        <p className="text-xs text-slate-500 mb-1 font-semibold">Total do Pedido</p>
                                        <Input
                                            type="number"
                                            value={totalPedido || ''}
                                            onChange={(e) => atualizarTotalPedido(material, e.target.value)}
                                            placeholder="0"
                                            className="h-8 text-lg font-bold text-blue-600 border-none p-0"
                                        />
                                    </div>
                                    <div className="bg-white rounded-lg p-3 border border-slate-200">
                                        <p className="text-xs text-slate-500 mb-1">Produzido</p>
                                        <p className="text-xl font-bold text-green-600">{produzidoTotal}</p>
                                    </div>
                                    <div className="bg-white rounded-lg p-3 border border-slate-200">
                                        <p className="text-xs text-slate-500 mb-1">Faltante</p>
                                        <p className="text-xl font-bold text-orange-600">{faltante}</p>
                                    </div>
                                    <div className="bg-white rounded-lg p-3 border border-slate-200">
                                        <p className="text-xs text-slate-500 mb-1">Progresso</p>
                                        <p className="text-xl font-bold text-purple-600">{porcentagem}%</p>
                                    </div>
                                </div>

                                {/* Barra de Progresso */}
                                {totalPedido > 0 && (
                                    <div className="mt-3 bg-slate-200 rounded-full h-3 overflow-hidden">
                                        <div 
                                            className="bg-gradient-to-r from-green-500 to-green-600 h-full transition-all duration-300"
                                            style={{ width: `${Math.min(100, porcentagem)}%` }}
                                        />
                                    </div>
                                )}
                            </div>

                            {/* Tabela por Hora */}
                            {detalhePorHora.length > 0 && (
                                <div className="p-4">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="bg-slate-100 border-b border-slate-300">
                                                <th className="px-3 py-2 text-left font-semibold text-slate-700">Hora</th>
                                                <th className="px-3 py-2 text-center font-semibold text-slate-700">Produção</th>
                                                <th className="px-3 py-2 text-center font-semibold text-slate-700">Produzido</th>
                                                <th className="px-3 py-2 text-center font-semibold text-slate-700">Faltante</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {detalhePorHora.map((linha, idx) => (
                                                <tr key={idx} className="border-b border-slate-200 hover:bg-slate-50">
                                                    <td className="px-3 py-2 font-medium text-slate-700">{linha.hora}</td>
                                                    <td className="px-3 py-2 text-center text-blue-600 font-semibold">
                                                        {linha.produzido > 0 ? `+${linha.produzido}` : '-'}
                                                    </td>
                                                    <td className="px-3 py-2 text-center text-green-600 font-semibold">
                                                        {linha.acumulado}
                                                    </td>
                                                    <td className="px-3 py-2 text-center text-orange-600 font-semibold">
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
                    <div className="text-center py-8 text-slate-500">
                        <p>Configure as dimensões e produtos das equipes acima para ver o controle de pedidos.</p>
                    </div>
                )}
            </div>
        </div>
    );
}