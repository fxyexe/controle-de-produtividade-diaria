import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';

export default function EstoqueCompensado() {
    const navigate = useNavigate();
    const [carregando, setCarregando] = useState(true);
    const [entradas, setEntradas] = useState([]);
    const [saidas, setSaidas] = useState([]);
    const [busca, setBusca] = useState('');
    const [materialSelecionado, setMaterialSelecionado] = useState(null);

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

    // Agrupa entradas por material
    const estoqueMap = {};
    entradas.forEach(m => {
        const key = m.material;
        if (!estoqueMap[key]) estoqueMap[key] = { material: key, chapas: 0, m3: 0, kg: 0, pacotes: 0, qualidades: {}, po: m.po, lote: m.lote };
        estoqueMap[key].chapas += Number(m.chapas) || 0;
        estoqueMap[key].m3 += Number(m.m3_pacote) || 0;
        estoqueMap[key].kg += Number(m.peso_kg) || 0;
        estoqueMap[key].pacotes += 1;
        const q = m.qualidade || '1 qualidade';
        estoqueMap[key].qualidades[q] = (estoqueMap[key].qualidades[q] || 0) + (Number(m.chapas) || 0);
    });

    // Agrupa saídas por material
    const saidasMap = {};
    saidas.forEach(s => {
        const key = s.material;
        if (!saidasMap[key]) saidasMap[key] = { chapas: 0, m3: 0 };
        saidasMap[key].chapas += Number(s.chapas) || 0;
        saidasMap[key].m3 += Number(s.m3_pacote) || 0;
    });

    const todosMateriais = [...new Set([
        ...Object.keys(estoqueMap),
        ...Object.keys(saidasMap)
    ])].sort();

    const filtrados = todosMateriais.filter(m =>
        m.toLowerCase().includes(busca.toLowerCase())
    );

    // Movimentações do material selecionado
    const movimentacoes = materialSelecionado
        ? [
            ...entradas.filter(e => e.material === materialSelecionado).map(e => ({
                data: e.created_date,
                tipo: 'ENTRADA',
                obs: `Entrada via Finalização`,
                chapas: Number(e.chapas) || 0,
                m3: e.m3_pacote,
                po: e.po,
                qualidade: e.qualidade,
                turno: e.turno,
            })),
            ...saidas.filter(s => s.material === materialSelecionado).map(s => ({
                data: s.created_date,
                tipo: 'SAÍDA',
                obs: `Saída via scanner`,
                chapas: Number(s.chapas) || 0,
                m3: s.m3_pacote,
                po: s.po,
                qualidade: s.qualidade,
                turno: s.turno,
            })),
        ].sort((a, b) => new Date(b.data) - new Date(a.data))
        : [];

    // Totais do material selecionado
    const estoqSel = materialSelecionado ? (estoqueMap[materialSelecionado] || { chapas: 0, m3: 0, kg: 0 }) : null;
    const saidaSel = materialSelecionado ? (saidasMap[materialSelecionado] || { chapas: 0, m3: 0 }) : null;

    // Totais gerais
    const totalChapas = Object.values(estoqueMap).reduce((a, v) => a + v.chapas, 0);
    const totalM3 = Object.values(estoqueMap).reduce((a, v) => a + v.m3, 0);
    const totalKg = Object.values(estoqueMap).reduce((a, v) => a + v.kg, 0);

    const fmtData = (d) => d ? new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '-';

    return (
        <div className="min-h-screen bg-[#d4e0ec] flex flex-col text-xs select-none" style={{ fontFamily: 'Tahoma, Arial, sans-serif' }}>

            {/* Barra de título */}
            <div className="bg-[#1a4a7a] text-white px-3 py-1 flex items-center justify-between text-xs font-bold">
                <span>Controle de estoque</span>
                <button onClick={() => navigate(createPageUrl('Acabamento'))} className="text-white hover:text-yellow-300 text-xs">← Voltar</button>
            </div>

            {/* Toolbar superior */}
            <div className="bg-[#e8f0f8] border-b border-[#a0b8d0] px-2 py-1 flex items-center gap-1">
                <ToolBtn icon="📋" label="Cadastrar" sub="Produto (F1)" />
                <ToolBtn icon="✏️" label="Alterar" sub="Produto (F2)" />
                <ToolBtn icon="📄" label="Duplicar" sub="Produto (F3)" />
                <ToolBtn icon="❌" label="Excluir" sub="Produto (F4)" red />
            </div>

            {/* Filtro */}
            <div className="bg-[#e8f0f8] border-b border-[#a0b8d0] px-2 py-1 flex items-center gap-3">
                <span className="font-bold text-[#1a4a7a]">Descrição:</span>
                <input
                    value={busca}
                    onChange={e => setBusca(e.target.value)}
                    className="border border-[#7a9abb] px-2 py-0.5 h-6 text-xs bg-white w-48 focus:outline-none"
                    placeholder="Buscar material..."
                />
                <button onClick={carregar} className="h-6 px-3 bg-[#1a4a7a] text-white text-xs border border-[#1a4a7a] hover:bg-[#2a5a8a]">
                    Pesquisar
                </button>
                <label className="flex items-center gap-1 ml-2">
                    <input type="checkbox" className="w-3 h-3" />
                    <span>Itens em falta</span>
                </label>
                <button className="ml-2 h-6 px-3 border border-[#7a9abb] bg-[#e8f0f8] hover:bg-[#d0e0f0] text-xs">Etiquetas</button>
            </div>

            {/* Tabela superior - Produtos */}
            <div className="flex-none overflow-auto bg-white border-b border-[#a0b8d0]" style={{ height: '220px' }}>
                {carregando ? (
                    <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-gray-400" /></div>
                ) : (
                    <table className="w-full text-xs border-collapse" style={{ minWidth: '800px' }}>
                        <thead className="bg-[#c8d8e8] sticky top-0">
                            <tr>
                                <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Código</th>
                                <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Descrição</th>
                                <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Classificação</th>
                                <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Unidade</th>
                                <th className="px-2 py-1 border border-[#a0b8d0] text-right font-bold text-[#1a4a7a]">Atual (ch)</th>
                                <th className="px-2 py-1 border border-[#a0b8d0] text-right font-bold text-[#1a4a7a]">M³</th>
                                <th className="px-2 py-1 border border-[#a0b8d0] text-right font-bold text-[#1a4a7a]">Saídas (ch)</th>
                                <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Qualidades</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtrados.map((mat, idx) => {
                                const e = estoqueMap[mat] || { chapas: 0, m3: 0, kg: 0, pacotes: 0, qualidades: {} };
                                const s = saidasMap[mat] || { chapas: 0, m3: 0 };
                                const semEstoque = e.chapas === 0;
                                const selecionado = materialSelecionado === mat;
                                return (
                                    <tr
                                        key={mat}
                                        onClick={() => setMaterialSelecionado(selecionado ? null : mat)}
                                        className={`cursor-pointer border-b border-[#d0dce8] ${selecionado ? 'bg-[#b8d0e8]' : idx % 2 === 0 ? 'bg-white' : 'bg-[#eef4fa]'} hover:bg-[#d8ecf8]`}
                                    >
                                        <td className="px-2 py-0.5 border-r border-[#d0dce8] text-gray-500">{idx + 1}</td>
                                        <td className={`px-2 py-0.5 border-r border-[#d0dce8] font-medium ${semEstoque ? 'text-red-600' : 'text-[#1a4a7a] underline cursor-pointer'}`}>{mat}</td>
                                        <td className="px-2 py-0.5 border-r border-[#d0dce8] text-gray-500">{e.po || '-'}</td>
                                        <td className="px-2 py-0.5 border-r border-[#d0dce8]">CH</td>
                                        <td className={`px-2 py-0.5 border-r border-[#d0dce8] text-right font-bold ${semEstoque ? 'text-red-600' : 'text-[#0066cc]'}`}>
                                            {e.chapas.toLocaleString('pt-BR')},0000
                                        </td>
                                        <td className="px-2 py-0.5 border-r border-[#d0dce8] text-right text-[#0066cc]">
                                            {e.m3.toFixed(3)}
                                        </td>
                                        <td className={`px-2 py-0.5 border-r border-[#d0dce8] text-right ${s.chapas > 0 ? 'text-red-600 font-bold' : 'text-gray-400'}`}>
                                            {s.chapas > 0 ? s.chapas.toLocaleString('pt-BR') : '-'}
                                        </td>
                                        <td className="px-2 py-0.5 text-gray-500">
                                            {Object.entries(e.qualidades).map(([q, ch]) => (
                                                <span key={q} className="mr-1">{q.split(' ')[0]}({ch})</span>
                                            ))}
                                        </td>
                                    </tr>
                                );
                            })}
                            {filtrados.length === 0 && (
                                <tr><td colSpan={8} className="py-8 text-center text-gray-400">Nenhum material encontrado.</td></tr>
                            )}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Toolbar inferior */}
            <div className="bg-[#e8f0f8] border-b border-[#a0b8d0] px-2 py-1 flex items-center gap-1">
                <ToolBtn icon="📥" label="Entrada no" sub="Estoque (F5)" />
                <ToolBtn icon="📤" label="Saída do" sub="Estoque (F6)" />
                <ToolBtn icon="✏️" label="Alterar" sub="Registro (F7)" />
                <ToolBtn icon="❌" label="Excluir" sub="Registro (F8)" red />
                <ToolBtn icon="📊" label="Grade de" sub="Produtos (F10)" />
            </div>

            {/* Tabela inferior - Movimentações */}
            <div className="flex-1 overflow-auto bg-white border-b border-[#a0b8d0]">
                <table className="w-full text-xs border-collapse" style={{ minWidth: '800px' }}>
                    <thead className="bg-[#c8d8e8] sticky top-0">
                        <tr>
                            <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Data</th>
                            <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Tipo</th>
                            <th className="px-2 py-1 border border-[#a0b8d0] text-right font-bold text-[#1a4a7a]">Qtde.</th>
                            <th className="px-2 py-1 border border-[#a0b8d0] text-right font-bold text-[#1a4a7a]">M³</th>
                            <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Observações</th>
                            <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">P.O.</th>
                            <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Qualidade</th>
                            <th className="px-2 py-1 border border-[#a0b8d0] text-left font-bold text-[#1a4a7a]">Turno</th>
                        </tr>
                    </thead>
                    <tbody>
                        {!materialSelecionado && (
                            <tr><td colSpan={8} className="py-6 text-center text-gray-400 italic">Selecione um material acima para ver as movimentações.</td></tr>
                        )}
                        {movimentacoes.map((m, i) => (
                            <tr key={i} className={`border-b border-[#d0dce8] ${i % 2 === 0 ? 'bg-white' : 'bg-[#eef4fa]'} hover:bg-[#d8ecf8]`}>
                                <td className="px-2 py-0.5 border-r border-[#d0dce8] text-[#0066cc]">{fmtData(m.data)}</td>
                                <td className={`px-2 py-0.5 border-r border-[#d0dce8] font-bold ${m.tipo === 'ENTRADA' ? 'text-green-700' : 'text-red-600'}`}>{m.tipo}</td>
                                <td className={`px-2 py-0.5 border-r border-[#d0dce8] text-right font-bold ${m.tipo === 'ENTRADA' ? 'text-[#0066cc]' : 'text-red-600'}`}>
                                    {m.tipo === 'SAÍDA' ? '-' : ''}{m.chapas}
                                </td>
                                <td className="px-2 py-0.5 border-r border-[#d0dce8] text-right">{m.m3 ? Number(m.m3).toFixed(3) : '-'}</td>
                                <td className="px-2 py-0.5 border-r border-[#d0dce8]">{m.obs}</td>
                                <td className="px-2 py-0.5 border-r border-[#d0dce8]">{m.po || '-'}</td>
                                <td className="px-2 py-0.5 border-r border-[#d0dce8]">{m.qualidade || '-'}</td>
                                <td className="px-2 py-0.5">{m.turno || '-'}</td>
                            </tr>
                        ))}
                        {materialSelecionado && movimentacoes.length === 0 && (
                            <tr><td colSpan={8} className="py-6 text-center text-gray-400">Nenhuma movimentação encontrada.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Rodapé com totais */}
            <div className="bg-[#e8f0f8] border-t border-[#a0b8d0] px-3 py-1 text-xs flex flex-wrap gap-6 font-semibold text-[#1a4a7a]">
                {materialSelecionado && estoqSel ? (
                    <>
                        <span>Chapas em Estoque: <span className="text-[#0066cc] font-bold">{estoqSel.chapas.toLocaleString('pt-BR')}</span></span>
                        <span>M³ em Estoque: <span className="text-[#0066cc] font-bold">{estoqSel.m3.toFixed(3)}</span></span>
                        <span>Total Saídas: <span className="text-red-600 font-bold">{saidaSel?.chapas || 0}</span></span>
                        <span>Kg em Estoque: <span className="text-purple-700 font-bold">{estoqSel.kg.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} kg</span></span>
                    </>
                ) : (
                    <>
                        <span>Quantidade Total: <span className="text-[#0066cc] font-bold">{totalChapas.toLocaleString('pt-BR')}</span></span>
                        <span>Total M³: <span className="text-[#0066cc] font-bold">{totalM3.toFixed(3)}</span></span>
                        <span>Total Kg: <span className="text-purple-700 font-bold">{totalKg.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} kg</span></span>
                        <span>Materiais: <span className="font-bold">{todosMateriais.length}</span></span>
                    </>
                )}
            </div>
        </div>
    );
}

function ToolBtn({ icon, label, sub, red }) {
    return (
        <button className={`flex items-center gap-2 px-3 py-1 border ${red ? 'border-[#c0a0a0] bg-[#f0e0e0] hover:bg-[#f8d0d0]' : 'border-[#a0b8d0] bg-white hover:bg-[#d0e8f8]'} rounded text-xs min-w-[90px]`}>
            <span className="text-lg">{icon}</span>
            <span className="text-left leading-tight">
                <div className="font-bold text-[#1a4a7a]">{label}</div>
                <div className="text-gray-500 text-[10px]">{sub}</div>
            </span>
        </button>
    );
}