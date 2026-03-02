import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Loader2, Plus, Search, ChevronLeft, ChevronRight, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const hoje = () => new Date().toISOString().split('T')[0];

const FORM_VAZIO = {
    data: hoje(),
    tipo: 'ENTRADA',
    descricao: '',
    valor: '',
    forma_pagamento: 'A VISTA',
    material: '',
    observacao: ''
};

const fmt = (v) => Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const diaSemana = (data) => {
    const dias = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
    const meses = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
    const d = new Date(data + 'T12:00:00');
    return `${dias[d.getDay()]}, ${d.getDate()} de ${meses[d.getMonth()]} de ${d.getFullYear()}`;
};

export default function FluxoCaixa() {
    const navigate = useNavigate();
    const [lista, setLista] = useState([]);
    const [materiaisEstoque, setMateriaisEstoque] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [salvando, setSalvando] = useState(false);
    const [removendo, setRemovendo] = useState(null);
    const [form, setForm] = useState({ ...FORM_VAZIO });
    const [showForm, setShowForm] = useState(false);
    const [dataSelecionada, setDataSelecionada] = useState(hoje());
    const [busca, setBusca] = useState('');
    const [itemSelecionado, setItemSelecionado] = useState(null);

    const set = (f, v) => setForm(prev => ({ ...prev, [f]: v }));

    useEffect(() => { carregarDados(); }, [dataSelecionada]);

    const carregarDados = async () => {
        setCarregando(true);
        try {
            const [todos, materiais] = await Promise.all([
                base44.entities.FluxoCaixa.list('-created_date'),
                base44.entities.MaterialEstoque.list('-created_date')
            ]);
            setLista(todos);
            setMateriaisEstoque(materiais);
        } catch (e) {
            toast.error('Erro ao carregar: ' + e.message);
        }
        setCarregando(false);
    };

    const handleSalvar = async () => {
        if (!form.descricao.trim()) { toast.error('Informe a descrição'); return; }
        if (!form.valor || Number(form.valor) <= 0) { toast.error('Informe o valor'); return; }
        setSalvando(true);
        try {
            const reg = { ...form, valor: Number(form.valor) };
            const criado = await base44.entities.FluxoCaixa.create(reg);
            setLista(prev => [criado, ...prev]);
            setForm({ ...FORM_VAZIO });
            setShowForm(false);
            toast.success('Lançamento adicionado!');
        } catch (e) {
            toast.error('Erro ao salvar: ' + e.message);
        }
        setSalvando(false);
    };

    const handleRemover = async (id) => {
        if (!confirm('Remover este lançamento?')) return;
        setRemovendo(id);
        try {
            await base44.entities.FluxoCaixa.delete(id);
            setLista(prev => prev.filter(i => i.id !== id));
            setItemSelecionado(null);
            toast.success('Removido!');
        } catch (e) {
            toast.error('Erro: ' + e.message);
        }
        setRemovendo(null);
    };

    const mudarDia = (delta) => {
        const d = new Date(dataSelecionada + 'T12:00:00');
        d.setDate(d.getDate() + delta);
        setDataSelecionada(d.toISOString().split('T')[0]);
    };

    // Filtrar pelo dia selecionado
    const doDia = lista.filter(i => {
        const dataItem = i.data ? i.data.split('T')[0] : '';
        return dataItem === dataSelecionada;
    });

    // M³ por material do dia (MaterialEstoque criado na data selecionada)
    const materiaisDoDia = materiaisEstoque.filter(m => {
        const dataItem = m.created_date ? m.created_date.split('T')[0] : '';
        return dataItem === dataSelecionada;
    });
    // Agrupar M³ por material
    const m3Map = {};
    materiaisDoDia.forEach(m => {
        const key = m.material;
        if (!m3Map[key]) m3Map[key] = { material: key, m3: 0, chapas: 0 };
        m3Map[key].m3 += Number(m.m3_pacote) || 0;
        m3Map[key].chapas += Number(m.chapas) || 0;
    });
    const resumoM3 = Object.values(m3Map);
    const totalM3Dia = resumoM3.reduce((a, i) => a + i.m3, 0);
    const filtrados = busca
        ? doDia.filter(i => i.descricao?.toLowerCase().includes(busca.toLowerCase()) || i.material?.toLowerCase().includes(busca.toLowerCase()))
        : doDia;

    // Lançamentos sintéticos gerados a partir do MaterialEstoque (para exibir nas colunas)
    const lancamentosSinteticos = materiaisDoDia.map(m => ({
        id: `sintetico_${m.id}`,
        tipo: 'ENTRADA',
        valor: Number(m.m3_pacote) || 0,
        descricao: m.material,
        isSintetico: true
    }));
    const todosLancamentos = [...doDia, ...lancamentosSinteticos];
    const filtradosTodos = busca
        ? todosLancamentos.filter(i => i.descricao?.toLowerCase().includes(busca.toLowerCase()))
        : todosLancamentos;


    const entradas = doDia.filter(i => i.tipo === 'ENTRADA');
    const saidas = doDia.filter(i => i.tipo === 'SAIDA');
    const totalEntradas = entradas.reduce((a, i) => a + (Number(i.valor) || 0), 0);
    const totalSaidas = saidas.reduce((a, i) => a + (Number(i.valor) || 0), 0);
    const geral = totalEntradas - totalSaidas;

    // Resumo por descrição (para coluna Resumo Diário)
    const resumoMap = {};
    doDia.forEach(i => {
        const key = i.descricao;
        if (!resumoMap[key]) resumoMap[key] = { descricao: key, valor: 0, tipo: i.tipo };
        resumoMap[key].valor += Number(i.valor) || 0;
    });
    const resumoDiario = Object.values(resumoMap);

    // Dados gráfico
    const chartData = resumoDiario.map(r => ({
        name: r.descricao.length > 12 ? r.descricao.substring(0, 12) + '...' : r.descricao,
        Valor: r.valor
    }));

    // Análises automáticas do dia (acabamento)
    const totalChapasDia = materiaisDoDia.reduce((a, m) => a + (Number(m.chapas) || 0), 0);
    const totalPesoDia = materiaisDoDia.reduce((a, m) => a + (Number(m.peso_kg) || 0), 0);
    const qualidadesMap = {};
    materiaisDoDia.forEach(m => {
        const q = m.qualidade || '1 qualidade';
        if (!qualidadesMap[q]) qualidadesMap[q] = { qualidade: q, chapas: 0, m3: 0 };
        qualidadesMap[q].chapas += Number(m.chapas) || 0;
        qualidadesMap[q].m3 += Number(m.m3_pacote) || 0;
    });
    const resumoQualidade = Object.values(qualidadesMap);
    const turnosMap = {};
    materiaisDoDia.forEach(m => {
        const t = m.turno || 'TURNO A';
        if (!turnosMap[t]) turnosMap[t] = { turno: t, chapas: 0, m3: 0 };
        turnosMap[t].chapas += Number(m.chapas) || 0;
        turnosMap[t].m3 += Number(m.m3_pacote) || 0;
    });
    const resumoTurnos = Object.values(turnosMap);

    // Análises geradas automaticamente como "lançamentos" para o Resumo Diário
    const analisesAutomaticas = [
        ...(totalChapasDia > 0 ? [{ descricao: `📦 Total chapas finalizadas`, detalhe: `${totalChapasDia} un`, tipo: 'INFO' }] : []),
        ...(totalM3Dia > 0 ? [{ descricao: `📐 Volume total produzido`, detalhe: `${totalM3Dia.toFixed(3)} m³`, tipo: 'INFO' }] : []),
        ...(totalPesoDia > 0 ? [{ descricao: `⚖️ Peso total (Kg)`, detalhe: `${totalPesoDia.toLocaleString('pt-BR', {minimumFractionDigits:2})} kg`, tipo: 'INFO' }] : []),
        ...resumoQualidade.map(q => ({ descricao: `🏷️ ${q.qualidade}`, detalhe: `${q.chapas} ch / ${q.m3.toFixed(3)} m³`, tipo: 'QUALIDADE' })),
        ...resumoTurnos.map(t => ({ descricao: `🕐 ${t.turno}`, detalhe: `${t.chapas} ch / ${t.m3.toFixed(3)} m³`, tipo: 'TURNO' })),
        ...(materiaisDoDia.length > 0 ? [{ descricao: `📋 Pacotes registrados`, detalhe: `${materiaisDoDia.length} pacote(s)`, tipo: 'INFO' }] : []),
        ...(totalEntradas > 0 ? [{ descricao: `💰 Entradas financeiras`, detalhe: `R$ ${fmt(totalEntradas)}`, tipo: 'FINANCEIRO' }] : []),
        ...(totalSaidas > 0 ? [{ descricao: `💸 Saídas financeiras`, detalhe: `R$ ${fmt(totalSaidas)}`, tipo: 'FINANCEIRO' }] : []),
        ...(geral !== 0 ? [{ descricao: `📊 Saldo do dia`, detalhe: `R$ ${fmt(geral)}`, tipo: geral >= 0 ? 'POSITIVO' : 'NEGATIVO' }] : []),
    ];

    return (
        <div className="min-h-screen bg-gray-300 flex flex-col text-xs select-none">

            {/* Header */}
            <div className="bg-blue-800 text-white px-4 py-2 flex items-center justify-between">
                <span className="text-2xl font-extrabold tracking-wide">FLUXO DE CAIXA</span>
                <span className="text-lg font-semibold">{diaSemana(dataSelecionada)}</span>
                <div className="flex gap-2 text-xs">
                    <span className="flex items-center gap-1"><span className="w-3 h-3 bg-green-400 inline-block rounded-sm"></span> Entradas</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-3 bg-red-400 inline-block rounded-sm"></span> Saídas</span>
                </div>
            </div>

            {/* Toolbar */}
            <div className="bg-gray-200 border-b border-gray-400 px-3 py-1 flex items-center gap-3">
                <button type="button" onClick={() => navigate(createPageUrl('Acabamento'))}
                    className="flex flex-col items-center gap-0.5 px-3 py-1 bg-white border border-gray-400 rounded hover:bg-gray-50 min-w-[60px]">
                    <ArrowLeft className="w-5 h-5 text-gray-600" />
                    <span className="text-xs">Voltar</span>
                </button>
                <button type="button" onClick={() => { setForm({ ...FORM_VAZIO }); setShowForm(true); }}
                    className="flex flex-col items-center gap-0.5 px-3 py-1 bg-white border border-gray-400 rounded hover:bg-gray-50 min-w-[60px]">
                    <Plus className="w-5 h-5 text-green-600" />
                    <span className="text-xs">Lançamento</span>
                </button>
                <button type="button" onClick={carregarDados}
                    className="flex flex-col items-center gap-0.5 px-3 py-1 bg-white border border-gray-400 rounded hover:bg-gray-50 min-w-[60px]">
                    <Search className="w-5 h-5 text-blue-600" />
                    <span className="text-xs">Atualizar</span>
                </button>
                <button type="button" onClick={() => mudarDia(-1)}
                    className="flex flex-col items-center gap-0.5 px-3 py-1 bg-white border border-gray-400 rounded hover:bg-gray-50 min-w-[60px]">
                    <ChevronLeft className="w-5 h-5" />
                    <span className="text-xs">Anterior</span>
                </button>
                <button type="button" onClick={() => mudarDia(1)}
                    className="flex flex-col items-center gap-0.5 px-3 py-1 bg-white border border-gray-400 rounded hover:bg-gray-50 min-w-[60px]">
                    <ChevronRight className="w-5 h-5" />
                    <span className="text-xs">Próximo</span>
                </button>
                <button type="button" onClick={() => setDataSelecionada(hoje())}
                    className="flex flex-col items-center gap-0.5 px-3 py-1 bg-white border border-gray-400 rounded hover:bg-gray-50 min-w-[60px]">
                    <span className="text-lg font-bold text-blue-700">↔</span>
                    <span className="text-xs">Hoje</span>
                </button>

                <div className="ml-4">
                    <input type="date" value={dataSelecionada} onChange={e => setDataSelecionada(e.target.value)}
                        className="border border-gray-400 rounded px-2 py-1 text-xs bg-white" />
                </div>

                <div className="ml-auto flex items-center gap-1">
                    <Input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar..." className="h-7 text-xs w-36" />
                </div>

                <div className="flex gap-2 text-xs">
                    <span className="text-green-700 font-bold">■ Entradas</span>
                    <span className="text-red-700 font-bold">■ Saídas</span>
                </div>
            </div>

            {/* Atalhos */}
            <div className="bg-blue-700 text-white flex gap-4 px-3 py-0.5 text-xs">
                <span><span className="bg-blue-900 px-1 rounded">Lançamento Caixa</span></span>
                <span><span className="bg-blue-900 px-1 rounded">Ctrl+P</span></span>
                <span><span className="bg-blue-900 px-1 rounded">F5</span></span>
                <span><span className="bg-blue-900 px-1 rounded">F6</span></span>
                <span><span className="bg-blue-900 px-1 rounded">F7</span></span>
                <span><span className="bg-blue-900 px-1 rounded">F8</span></span>
                <span className="ml-auto">Relatórios Fluxo de Caixa</span>
                <span className="bg-blue-500 px-2 rounded">Detalhado</span>
                <span className="bg-blue-500 px-2 rounded">Resumido</span>
            </div>

            {/* Corpo principal - 4 colunas */}
            <div className="flex-1 flex gap-0 overflow-hidden" style={{ minHeight: 0 }}>

                {/* Coluna 1 - Lançamentos Diários */}
                <div className="w-56 flex flex-col border-r border-gray-400 bg-gray-100">
                    <div className="bg-gray-400 text-center font-bold py-1 text-xs border-b border-gray-500">Lançamentos Diários</div>
                    <div className="bg-blue-100 grid grid-cols-3 text-xs font-semibold border-b border-gray-300 px-1 py-0.5">
                        <span>Operação</span><span className="text-right">Qtd/Valor</span><span className="pl-1">Descrição</span>
                    </div>
                    <div className="flex-1 overflow-y-auto">
                        {carregando ? (
                            <div className="flex justify-center py-4"><Loader2 className="w-4 h-4 animate-spin" /></div>
                        ) : filtradosTodos.length === 0 ? (
                            <div className="text-center text-gray-400 py-4 text-xs">Sem lançamentos</div>
                        ) : (
                            filtradosTodos.map((item, i) => (
                                <div key={item.id}
                                    onClick={() => !item.isSintetico && setItemSelecionado(itemSelecionado?.id === item.id ? null : item)}
                                    className={`grid grid-cols-3 px-1 py-0.5 cursor-pointer border-b border-gray-200 text-xs ${itemSelecionado?.id === item.id ? 'bg-blue-200' : i % 2 === 0 ? 'bg-white' : 'bg-blue-50'} hover:bg-yellow-50`}>
                                    <span className={`font-bold ${item.tipo === 'SAIDA' ? 'text-red-600' : item.isSintetico ? 'text-blue-600' : 'text-green-700'}`}>
                                        {item.isSintetico ? 'M³' : item.tipo}
                                    </span>
                                    <span className="text-right">{item.isSintetico ? (item.valor > 0 ? item.valor.toFixed(3) : '-') : fmt(item.valor)}</span>
                                    <span className="pl-1 truncate">{item.descricao}</span>
                                </div>
                            ))
                        )}
                    </div>
                    {itemSelecionado && !itemSelecionado.isSintetico && (
                        <div className="border-t border-gray-300 p-1 bg-yellow-50 flex gap-1">
                            <button type="button" onClick={() => handleRemover(itemSelecionado.id)} disabled={removendo === itemSelecionado.id}
                                className="text-xs bg-red-600 text-white px-2 py-0.5 rounded hover:bg-red-700 disabled:opacity-50">
                                🗑️ Excluir
                            </button>
                        </div>
                    )}
                    <div className="border-t border-gray-400 px-1 py-0.5 text-xs text-gray-500">
                        {filtradosTodos.length} registros • {doDia.length} financ. + {materiaisDoDia.length} m³
                    </div>
                </div>

                {/* Coluna 2 - Detalhado */}
                <div className="w-56 flex flex-col border-r border-gray-400 bg-gray-100">
                    <div className="bg-gray-400 text-center font-bold py-1 text-xs border-b border-gray-500">Detalhado</div>
                    <div className="flex-1 overflow-y-auto">
                        {/* Lançamentos financeiros */}
                        {doDia.length > 0 && (
                            <div className="bg-green-700 text-white text-xs font-bold px-2 py-0.5">💰 Financeiro</div>
                        )}
                        {doDia.map((item, i) => (
                            <div key={item.id} className={`px-2 py-1 text-xs border-b border-gray-200 ${i % 2 === 0 ? 'bg-white' : 'bg-green-50'}`}>
                                <div className="flex justify-between">
                                    <span className="font-semibold truncate max-w-[120px]">{item.descricao}</span>
                                    <span className={`font-bold ${item.tipo === 'SAIDA' ? 'text-red-600' : 'text-green-700'}`}>
                                        {item.tipo === 'SAIDA' ? '-' : '+'}R$ {fmt(item.valor)}
                                    </span>
                                </div>
                                {item.forma_pagamento && <div className="text-gray-400">{item.forma_pagamento}</div>}
                                {item.observacao && <div className="text-gray-400 truncate">{item.observacao}</div>}
                            </div>
                        ))}
                        {/* Materiais do dia */}
                        {materiaisDoDia.length > 0 && (
                            <div className="bg-blue-700 text-white text-xs font-bold px-2 py-0.5 mt-1">📦 Acabamento</div>
                        )}
                        {materiaisDoDia.map((m, i) => (
                            <div key={m.id} className={`px-2 py-1 text-xs border-b border-gray-200 ${i % 2 === 0 ? 'bg-white' : 'bg-blue-50'}`}>
                                <div className="font-semibold truncate text-blue-800">{m.material}</div>
                                <div className="text-gray-500">{m.chapas} chapas{m.m3_pacote ? ` | ${Number(m.m3_pacote).toFixed(3)} m³` : ''}{m.qualidade ? ` | ${m.qualidade}` : ''}</div>
                                <div className="text-gray-400">{m.turno}{m.acabamento ? ` | Acab: ${m.acabamento}` : ''}</div>
                            </div>
                        ))}
                        {doDia.length === 0 && materiaisDoDia.length === 0 && (
                            <div className="text-center text-gray-400 py-4 text-xs">Sem registros</div>
                        )}
                    </div>
                    <div className="border-t border-gray-400 px-1 py-0.5 text-xs text-gray-500">{doDia.length} financ. | {materiaisDoDia.length} pacotes</div>
                </div>

                {/* Coluna 3 - Resumo Diário + Análises */}
                <div className="flex-1 flex flex-col border-r border-gray-400 bg-gray-100" style={{ minWidth: 0 }}>
                    <div className="bg-gray-400 text-center font-bold py-1 text-xs border-b border-gray-500">Resumo Diário - Acabamento</div>
                    <div className="bg-blue-100 grid grid-cols-2 text-xs font-semibold border-b border-gray-300 px-1 py-0.5">
                        <span>Análise</span><span className="text-right">Detalhe</span>
                    </div>
                    <div className="overflow-y-auto" style={{ maxHeight: '200px' }}>
                        {analisesAutomaticas.map((r, i) => (
                            <div key={i} className={`grid grid-cols-2 px-1 py-0.5 text-xs border-b border-gray-200 ${i % 2 === 0 ? 'bg-white' : 'bg-blue-50'}`}>
                                <span className={`truncate font-medium ${
                                    r.tipo === 'NEGATIVO' ? 'text-red-600' :
                                    r.tipo === 'POSITIVO' ? 'text-green-700' :
                                    r.tipo === 'FINANCEIRO' ? 'text-blue-700' :
                                    r.tipo === 'TURNO' ? 'text-purple-700' :
                                    r.tipo === 'QUALIDADE' ? 'text-orange-600' :
                                    'text-gray-700'
                                }`}>{r.descricao}</span>
                                <span className="text-right font-semibold text-gray-700">{r.detalhe}</span>
                            </div>
                        ))}
                        {analisesAutomaticas.length === 0 && <div className="text-center text-gray-400 py-4 text-xs">Sem dados no dia</div>}
                    </div>

                    {/* Gráfico M³ por qualidade */}
                    <div className="flex-1 p-2 bg-white border-t border-gray-300">
                        <div className="text-xs font-semibold text-center text-gray-600 mb-1">M³ por Qualidade</div>
                        {resumoQualidade.length > 0 ? (
                            <ResponsiveContainer width="100%" height={140}>
                                <BarChart data={resumoQualidade.map(q => ({ name: q.qualidade.substring(0,10), M3: q.m3, Chapas: q.chapas }))} margin={{ top: 2, right: 4, left: -20, bottom: 2 }}>
                                    <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                                    <YAxis tick={{ fontSize: 9 }} />
                                    <Tooltip formatter={(v, name) => name === 'M3' ? v.toFixed(3) + ' m³' : v + ' ch'} />
                                    <Legend wrapperStyle={{ fontSize: 9 }} />
                                    <Bar dataKey="M3" fill="#4ade80" />
                                    <Bar dataKey="Chapas" fill="#60a5fa" />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-32 text-gray-300 text-xs">Sem dados para exibir</div>
                        )}
                    </div>
                </div>

                {/* Coluna 4 - M³ por Material */}
                <div className="w-64 flex flex-col bg-gray-100">
                    <div className="bg-gray-400 text-center font-bold py-1 text-xs border-b border-gray-500">M³ por Material</div>
                    <div className="bg-blue-100 grid grid-cols-3 text-xs font-semibold border-b border-gray-300 px-1 py-0.5">
                        <span className="col-span-2">Material</span>
                        <span className="text-right text-blue-700">M³</span>
                    </div>
                    <div className="overflow-y-auto" style={{ maxHeight: '160px' }}>
                        {resumoM3.map((m, i) => (
                            <div key={i} className={`grid grid-cols-3 px-1 py-0.5 text-xs border-b border-gray-200 ${i % 2 === 0 ? 'bg-white' : 'bg-blue-50'}`}>
                                <span className="truncate font-medium col-span-2">{m.material}</span>
                                <span className="text-right text-blue-700 font-semibold">{m.m3.toFixed(3)}</span>
                            </div>
                        ))}
                        {resumoM3.length === 0 && <div className="text-center text-gray-400 py-4 text-xs">Sem dados</div>}
                    </div>

                    {/* Gráfico M³ */}
                    <div className="flex-1 p-2 bg-white border-t border-gray-300">
                        <div className="text-xs font-semibold text-center text-gray-600 mb-1">M³ por Material do Dia</div>
                        {resumoM3.length > 0 ? (
                            <ResponsiveContainer width="100%" height={120}>
                                <BarChart data={resumoM3.map(m => ({ name: m.material.length > 10 ? m.material.substring(0,10)+'...' : m.material, M3: m.m3 }))} margin={{ top: 2, right: 4, left: -20, bottom: 2 }}>
                                    <XAxis dataKey="name" tick={{ fontSize: 8 }} />
                                    <YAxis tick={{ fontSize: 8 }} />
                                    <Tooltip formatter={(v) => v.toFixed(3) + ' m³'} />
                                    <Bar dataKey="M3" fill="#3b82f6" />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-28 text-gray-300 text-xs">Sem dados</div>
                        )}

                        {/* Total M³ */}
                        <div className="mt-2 text-xs border-t pt-1 flex justify-between font-bold">
                            <span className="text-gray-600">Total M³ do dia:</span>
                            <span className="text-blue-700">{totalM3Dia.toFixed(3)}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Rodapé totais */}
            <div className="bg-gray-800 text-white grid grid-cols-4 text-sm font-bold border-t-2 border-gray-600">
                <div className="px-4 py-2 flex flex-col border-r border-gray-600">
                    <span className="text-xs font-normal text-gray-400">Entradas</span>
                    <span className="text-green-400 text-base">{fmt(totalEntradas)}</span>
                </div>
                <div className="px-4 py-2 flex flex-col border-r border-gray-600">
                    <span className="text-xs font-normal text-gray-400">Saídas</span>
                    <span className="text-red-400 text-base">{fmt(totalSaidas)}</span>
                </div>
                <div className="px-4 py-2 flex flex-col border-r border-gray-600">
                    <span className="text-xs font-normal text-gray-400">Taxas</span>
                    <span className="text-yellow-300 text-base">0,00</span>
                </div>
                <div className="px-4 py-2 flex flex-col">
                    <span className="text-xs font-normal text-gray-400">Geral</span>
                    <span className={`text-base ${geral >= 0 ? 'text-green-400' : 'text-red-400'}`}>{fmt(geral)}</span>
                </div>
            </div>

            {/* Dialog Novo Lançamento */}
            <Dialog open={showForm} onOpenChange={setShowForm}>
                <DialogContent className="max-w-lg">
                    <DialogHeader><DialogTitle>Novo Lançamento de Caixa</DialogTitle></DialogHeader>
                    <div className="space-y-3 py-2">
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">Data *</label>
                                <Input type="date" value={form.data} onChange={e => set('data', e.target.value)} className="h-8 text-sm" />
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">Tipo *</label>
                                <Select value={form.tipo} onValueChange={v => set('tipo', v)}>
                                    <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="ENTRADA">✅ ENTRADA</SelectItem>
                                        <SelectItem value="SAIDA">❌ SAÍDA</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Descrição *</label>
                            <Input value={form.descricao} onChange={e => set('descricao', e.target.value)} className="h-8 text-sm" placeholder="Ex: Venda Compensado, Pagamento Fornecedor..." />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">Valor (R$) *</label>
                                <Input type="number" step="0.01" value={form.valor} onChange={e => set('valor', e.target.value)} className="h-8 text-sm" placeholder="0,00" />
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">Forma de Pagamento</label>
                                <Select value={form.forma_pagamento} onValueChange={v => set('forma_pagamento', v)}>
                                    <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="A VISTA">A VISTA</SelectItem>
                                        <SelectItem value="A PRAZO">A PRAZO</SelectItem>
                                        <SelectItem value="CARTÃO CRÉDITO">CARTÃO CRÉDITO</SelectItem>
                                        <SelectItem value="CHEQUE">CHEQUE</SelectItem>
                                        <SelectItem value="PIX">PIX</SelectItem>
                                        <SelectItem value="TRANSFERÊNCIA">TRANSFERÊNCIA</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Material/Produto</label>
                            <Input value={form.material} onChange={e => set('material', e.target.value)} className="h-8 text-sm" placeholder="Ex: Compensado 2,50 x 1,25 x 06mm" />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Observação</label>
                            <Input value={form.observacao} onChange={e => set('observacao', e.target.value)} className="h-8 text-sm" />
                        </div>
                    </div>
                    <div className="flex gap-2 pt-2">
                        <Button onClick={handleSalvar} disabled={salvando} className="bg-green-600 hover:bg-green-700 flex-1">
                            {salvando ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                            ✅ Salvar Lançamento
                        </Button>
                        <Button onClick={() => setShowForm(false)} variant="destructive" className="flex-1">❌ Cancelar</Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}