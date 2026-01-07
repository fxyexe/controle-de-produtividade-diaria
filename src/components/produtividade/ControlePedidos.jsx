import React, { useState } from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Plus, Trash2 } from "lucide-react";

export default function ControlePedidos({ pedidos = [], onUpdatePedidos, producao, equipes }) {
    const [novoPedido, setNovoPedido] = useState({
        dimensao: '',
        qualidade: '',
        contrato: '',
        total_pedido: ''
    });
    const [mostrarForm, setMostrarForm] = useState(false);

    // Calcular quanto foi produzido de cada material
    const calcularProduzido = (dimensao, espessura) => {
        let totalProduzido = 0;
        
        equipes.forEach(eq => {
            const config = eq;
            const materialEquipe = `${config.espessura_mm}x${config.dimensao}`;
            const materialPedido = `${espessura}x${dimensao}`;
            
            if (materialEquipe === materialPedido) {
                // Somar tudo que essa equipe produziu
                producao.forEach(row => {
                    const qtd = row[`equipe${eq.numero}`] || 0;
                    totalProduzido += qtd;
                });
            }
        });
        
        return totalProduzido;
    };

    const adicionarPedido = () => {
        if (!novoPedido.dimensao || !novoPedido.total_pedido) return;
        
        const [espessura, ...resto] = novoPedido.dimensao.split('x');
        const larguraComprimento = resto.join('x');
        
        const pedido = {
            id: Date.now(),
            espessura: parseInt(espessura),
            dimensao: larguraComprimento,
            qualidade: novoPedido.qualidade,
            contrato: novoPedido.contrato,
            total_pedido: parseInt(novoPedido.total_pedido)
        };
        
        onUpdatePedidos([...pedidos, pedido]);
        setNovoPedido({ dimensao: '', qualidade: '', contrato: '', total_pedido: '' });
        setMostrarForm(false);
    };

    const removerPedido = (id) => {
        onUpdatePedidos(pedidos.filter(p => p.id !== id));
    };

    const calcularProduzidoPorHora = (pedido) => {
        const resultado = [];
        let acumulado = 0;
        
        producao.forEach((row, idx) => {
            let produzidoNaHora = 0;
            
            equipes.forEach(eq => {
                const config = eq;
                const materialEquipe = `${config.espessura_mm}x${config.dimensao}`;
                const materialPedido = `${pedido.espessura}x${pedido.dimensao}`;
                
                if (materialEquipe === materialPedido) {
                    const qtd = row[`equipe${eq.numero}`] || 0;
                    produzidoNaHora += qtd;
                }
            });
            
            acumulado += produzidoNaHora;
            const faltante = pedido.total_pedido - acumulado;
            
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

    return (
        <div className="mt-6 bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-800">📋 Controle de Pedidos</h3>
                <Button 
                    size="sm" 
                    onClick={() => setMostrarForm(!mostrarForm)}
                    className="bg-blue-600 hover:bg-blue-700"
                >
                    <Plus className="w-4 h-4 mr-1" /> Novo Pedido
                </Button>
            </div>

            {mostrarForm && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                        <Input
                            placeholder="Dimensão (ex: 20x1250x2500)"
                            value={novoPedido.dimensao}
                            onChange={(e) => setNovoPedido({...novoPedido, dimensao: e.target.value})}
                            className="bg-white"
                        />
                        <Input
                            placeholder="Qualidade (ex: C+C)"
                            value={novoPedido.qualidade}
                            onChange={(e) => setNovoPedido({...novoPedido, qualidade: e.target.value})}
                            className="bg-white"
                        />
                        <Input
                            placeholder="Contrato (ex: 3433)"
                            value={novoPedido.contrato}
                            onChange={(e) => setNovoPedido({...novoPedido, contrato: e.target.value})}
                            className="bg-white"
                        />
                        <Input
                            type="number"
                            placeholder="Total do Pedido"
                            value={novoPedido.total_pedido}
                            onChange={(e) => setNovoPedido({...novoPedido, total_pedido: e.target.value})}
                            className="bg-white"
                        />
                        <Button onClick={adicionarPedido} className="bg-green-600 hover:bg-green-700">
                            Adicionar
                        </Button>
                    </div>
                </div>
            )}

            <div className="space-y-6">
                {pedidos.map(pedido => {
                    const produzidoTotal = calcularProduzido(pedido.dimensao, pedido.espessura);
                    const faltante = Math.max(0, pedido.total_pedido - produzidoTotal);
                    const porcentagem = ((produzidoTotal / pedido.total_pedido) * 100).toFixed(1);
                    const detalhePorHora = calcularProduzidoPorHora(pedido);

                    return (
                        <div key={pedido.id} className="border border-slate-300 rounded-lg overflow-hidden">
                            {/* Cabeçalho do Pedido */}
                            <div className="bg-gradient-to-r from-slate-100 to-slate-50 p-4 border-b border-slate-300">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <h4 className="font-bold text-slate-800 text-lg">
                                            {pedido.espessura}x{pedido.dimensao}
                                        </h4>
                                        <div className="flex gap-4 mt-1 text-sm text-slate-600">
                                            {pedido.qualidade && <span>Qualidade: {pedido.qualidade}</span>}
                                            {pedido.contrato && <span>Contrato: {pedido.contrato}</span>}
                                        </div>
                                    </div>
                                    <Button 
                                        variant="ghost" 
                                        size="sm"
                                        onClick={() => removerPedido(pedido.id)}
                                        className="text-red-600 hover:bg-red-50"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                </div>
                                
                                {/* Resumo */}
                                <div className="grid grid-cols-4 gap-3 mt-4">
                                    <div className="bg-white rounded-lg p-3 border border-slate-200">
                                        <p className="text-xs text-slate-500 mb-1">Total Pedido</p>
                                        <p className="text-xl font-bold text-blue-600">{pedido.total_pedido}</p>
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
                                <div className="mt-3 bg-slate-200 rounded-full h-3 overflow-hidden">
                                    <div 
                                        className="bg-gradient-to-r from-green-500 to-green-600 h-full transition-all duration-300"
                                        style={{ width: `${Math.min(100, porcentagem)}%` }}
                                    />
                                </div>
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

                {pedidos.length === 0 && !mostrarForm && (
                    <div className="text-center py-8 text-slate-500">
                        <p>Nenhum pedido cadastrado. Clique em "Novo Pedido" para começar.</p>
                    </div>
                )}
            </div>
        </div>
    );
}