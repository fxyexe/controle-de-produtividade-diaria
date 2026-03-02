import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Loader2, ArrowLeft, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';

export default function EstoqueCompensado() {
    const navigate = useNavigate();
    const [carregando, setCarregando] = useState(true);
    const [entradas, setEntradas] = useState([]);
    const [saidas, setSaidas] = useState([]);

    const carregar = async () => {
        setCarregando(true);
        const [ents, sais] = await Promise.all([
            base44.entities.MaterialEstoque.list('-created_date'),
            base44.entities.SaidaEstoque.list('-created_date'),
        ]);
        setEntradas(ents);
        setSaidas(sais);
        setCarregando(false);
    };

    useEffect(() => { carregar(); }, []);

    // Agrupa entradas (estoque atual) por material
    const estoqueAtual = {};
    entradas.forEach(m => {
        const key = m.material;
        if (!estoqueAtual[key]) estoqueAtual[key] = { material: key, chapas: 0, m3: 0, kg: 0, pacotes: 0, qualidades: {} };
        estoqueAtual[key].chapas += Number(m.chapas) || 0;
        estoqueAtual[key].m3 += Number(m.m3_pacote) || 0;
        estoqueAtual[key].kg += Number(m.peso_kg) || 0;
        estoqueAtual[key].pacotes += 1;
        const q = m.qualidade || '1 qualidade';
        estoqueAtual[key].qualidades[q] = (estoqueAtual[key].qualidades[q] || 0) + (Number(m.chapas) || 0);
    });

    // Agrupa saídas históricas por material
    const saidasPorMaterial = {};
    saidas.forEach(s => {
        const key = s.material;
        if (!saidasPorMaterial[key]) saidasPorMaterial[key] = { chapas: 0, m3: 0, kg: 0 };
        saidasPorMaterial[key].chapas += Number(s.chapas) || 0;
        saidasPorMaterial[key].m3 += Number(s.m3_pacote) || 0;
        saidasPorMaterial[key].kg += Number(s.peso_kg) || 0;
    });

    // Todos os materiais que já tiveram entrada ou saída
    const todosMateriais = [...new Set([
        ...Object.keys(estoqueAtual),
        ...Object.keys(saidasPorMaterial)
    ])].sort();

    const totais = {
        chapas: Object.values(estoqueAtual).reduce((a, v) => a + v.chapas, 0),
        m3: Object.values(estoqueAtual).reduce((a, v) => a + v.m3, 0),
        kg: Object.values(estoqueAtual).reduce((a, v) => a + v.kg, 0),
    };

    return (
        <div className="min-h-screen bg-gray-100 flex flex-col text-sm">

            {/* Header */}
            <div className="bg-slate-800 text-white px-4 py-3 flex items-center gap-4">
                <button onClick={() => navigate(createPageUrl('Acabamento'))} className="text-gray-300 hover:text-white flex items-center gap-1 text-sm">
                    <ArrowLeft className="w-4 h-4" /> Voltar
                </button>
                <h1 className="text-xl font-bold flex-1 text-center">📦 ESTOQUE DE COMPENSADO</h1>
                <button onClick={carregar} className="text-gray-300 hover:text-white flex items-center gap-1 text-sm">
                    <RefreshCw className="w-4 h-4" /> Atualizar
                </button>
            </div>

            {/* Totais */}
            <div className="grid grid-cols-3 gap-4 p-4">
                <div className="bg-green-600 text-white rounded-xl p-4 text-center">
                    <div className="text-3xl font-bold">{totais.chapas.toLocaleString('pt-BR')}</div>
                    <div className="text-green-200 text-sm">Chapas em Estoque</div>
                </div>
                <div className="bg-blue-600 text-white rounded-xl p-4 text-center">
                    <div className="text-3xl font-bold">{totais.m3.toFixed(3)}</div>
                    <div className="text-blue-200 text-sm">M³ em Estoque</div>
                </div>
                <div className="bg-purple-600 text-white rounded-xl p-4 text-center">
                    <div className="text-3xl font-bold">{totais.kg.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}</div>
                    <div className="text-purple-200 text-sm">Kg em Estoque</div>
                </div>
            </div>

            {/* Tabela */}
            {carregando ? (
                <div className="flex justify-center py-20">
                    <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
                </div>
            ) : (
                <div className="flex-1 overflow-auto px-4 pb-4">
                    <div className="bg-white rounded-xl shadow overflow-hidden">
                        <table className="w-full text-sm border-collapse">
                            <thead className="bg-slate-700 text-white">
                                <tr>
                                    <th className="px-3 py-2 text-left">Material</th>
                                    <th className="px-3 py-2 text-right">Pacotes</th>
                                    <th className="px-3 py-2 text-right">Chapas (Atual)</th>
                                    <th className="px-3 py-2 text-right">M³ (Atual)</th>
                                    <th className="px-3 py-2 text-right">Kg (Atual)</th>
                                    <th className="px-3 py-2 text-right text-red-300">Saídas (ch)</th>
                                    <th className="px-3 py-2 text-right text-red-300">Saídas (m³)</th>
                                    <th className="px-3 py-2 text-left">Qualidades</th>
                                </tr>
                            </thead>
                            <tbody>
                                {todosMateriais.map((mat, idx) => {
                                    const e = estoqueAtual[mat] || { chapas: 0, m3: 0, kg: 0, pacotes: 0, qualidades: {} };
                                    const s = saidasPorMaterial[mat] || { chapas: 0, m3: 0, kg: 0 };
                                    const semEstoque = e.chapas === 0;
                                    return (
                                        <tr key={mat} className={`border-b border-gray-100 ${semEstoque ? 'bg-red-50' : idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'} hover:bg-yellow-50`}>
                                            <td className={`px-3 py-2 font-medium ${semEstoque ? 'text-red-500' : 'text-slate-800'}`}>{mat}</td>
                                            <td className="px-3 py-2 text-right text-gray-500">{e.pacotes}</td>
                                            <td className={`px-3 py-2 text-right font-bold ${semEstoque ? 'text-red-500' : 'text-green-700'}`}>
                                                {e.chapas.toLocaleString('pt-BR')}
                                            </td>
                                            <td className="px-3 py-2 text-right text-blue-700">{e.m3.toFixed(3)}</td>
                                            <td className="px-3 py-2 text-right text-purple-700">{e.kg > 0 ? e.kg.toLocaleString('pt-BR', { maximumFractionDigits: 0 }) : '-'}</td>
                                            <td className="px-3 py-2 text-right text-red-500">{s.chapas > 0 ? s.chapas.toLocaleString('pt-BR') : '-'}</td>
                                            <td className="px-3 py-2 text-right text-red-500">{s.m3 > 0 ? s.m3.toFixed(3) : '-'}</td>
                                            <td className="px-3 py-2 text-xs text-gray-500">
                                                {Object.entries(e.qualidades).map(([q, ch]) => (
                                                    <span key={q} className="inline-block bg-gray-100 rounded px-1 mr-1">{q.split(' ')[0]} ({ch})</span>
                                                ))}
                                            </td>
                                        </tr>
                                    );
                                })}
                                {todosMateriais.length === 0 && (
                                    <tr>
                                        <td colSpan={8} className="py-10 text-center text-gray-400">Nenhum material cadastrado ainda.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Saídas recentes */}
                    {saidas.length > 0 && (
                        <div className="mt-6">
                            <h2 className="text-base font-bold text-slate-700 mb-2">📤 Últimas Saídas</h2>
                            <div className="bg-white rounded-xl shadow overflow-hidden">
                                <table className="w-full text-sm">
                                    <thead className="bg-red-600 text-white">
                                        <tr>
                                            <th className="px-3 py-2 text-left">Data/Hora</th>
                                            <th className="px-3 py-2 text-left">Material</th>
                                            <th className="px-3 py-2 text-right">Chapas</th>
                                            <th className="px-3 py-2 text-right">M³</th>
                                            <th className="px-3 py-2 text-left">P.O.</th>
                                            <th className="px-3 py-2 text-left">Qualidade</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {saidas.slice(0, 30).map((s, i) => (
                                            <tr key={s.id} className={i % 2 === 0 ? 'bg-red-50' : 'bg-white'}>
                                                <td className="px-3 py-1 text-gray-500 text-xs">
                                                    {s.created_date ? new Date(s.created_date).toLocaleString('pt-BR', { day:'2-digit', month:'2-digit', year:'2-digit', hour:'2-digit', minute:'2-digit' }) : '-'}
                                                </td>
                                                <td className="px-3 py-1 font-medium text-red-800">{s.material}</td>
                                                <td className="px-3 py-1 text-right font-bold text-red-700">{s.chapas}</td>
                                                <td className="px-3 py-1 text-right">{s.m3_pacote ? Number(s.m3_pacote).toFixed(3) : '-'}</td>
                                                <td className="px-3 py-1 text-gray-500">{s.po || '-'}</td>
                                                <td className="px-3 py-1 text-gray-500">{s.qualidade || '-'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}