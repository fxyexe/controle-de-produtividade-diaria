import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Loader2, Plus, Search, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';

const fmt = (v) => Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const mesAtual = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const FORM_VAZIO = {
    cliente: '',
    descricao: '',
    valor: '',
    data_vencimento: new Date().toISOString().split('T')[0],
    forma_pagamento: 'A PRAZO',
    status: 'Aberta',
    parcela: 1,
    total_parcelas: 1,
    valor_pago: '',
    data_pagamento: '',
    observacao: '',
    material: ''
};

export default function ContasReceber() {
    const navigate = useNavigate();
    const [lista, setLista] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [salvando, setSalvando] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ ...FORM_VAZIO });
    const [buscaPO, setBuscaPO] = useState('');
    const [poSelecionado, setPoSelecionado] = useState('');
    const [mesSelecionado, setMesSelecionado] = useState(mesAtual());
    const [itemSelecionado, setItemSelecionado] = useState(null);
    const [showBaixar, setShowBaixar] = useState(false);
    const [valorBaixa, setValorBaixa] = useState('');
    const [materiaisAcabamento, setMateriaisAcabamento] = useState([]);

    const set = (f, v) => setForm(prev => ({ ...prev, [f]: v }));

    useEffect(() => { carregar(); }, []);

    const carregar = async () => {
        setCarregando(true);
        try {
            const [dados, materiais] = await Promise.all([
                base44.entities.ContaReceber.list('-data_vencimento'),
                base44.entities.MaterialEstoque.list('-created_date')
            ]);
            // Atualizar status de vencidas automaticamente
            const hoje = new Date().toISOString().split('T')[0];
            const atualizadas = dados.map(d => {
                if (d.status === 'Aberta' && d.data_vencimento < hoje) return { ...d, status: 'Vencida' };
                return d;
            });
            setLista(atualizadas);
            setMateriaisAcabamento(materiais);
        } catch (e) {
            toast.error('Erro ao carregar: ' + e.message);
        }
        setCarregando(false);
    };

    const handleSalvar = async () => {
        if (!form.cliente.trim()) { toast.error('Informe o cliente'); return; }
        if (!form.valor || Number(form.valor) <= 0) { toast.error('Informe o valor'); return; }
        setSalvando(true);
        try {
            const reg = { ...form, valor: Number(form.valor), valor_pago: Number(form.valor_pago || 0) };
            const criado = await base44.entities.ContaReceber.create(reg);
            setLista(prev => [criado, ...prev]);
            setForm({ ...FORM_VAZIO });
            setShowForm(false);
            toast.success('Lançamento adicionado!');
        } catch (e) {
            toast.error('Erro ao salvar: ' + e.message);
        }
        setSalvando(false);
    };

    const handleBaixar = async () => {
        if (!itemSelecionado) return;
        const vp = Number(valorBaixa || itemSelecionado.valor);
        try {
            const atualizado = await base44.entities.ContaReceber.update(itemSelecionado.id, {
                valor_pago: vp,
                status: 'Paga',
                data_pagamento: new Date().toISOString().split('T')[0]
            });
            setLista(prev => prev.map(i => i.id === atualizado.id ? atualizado : i));
            setShowBaixar(false);
            setItemSelecionado(null);
            toast.success('Baixado com sucesso!');
        } catch (e) {
            toast.error('Erro: ' + e.message);
        }
    };

    const handleExcluir = async (id) => {
        if (!confirm('Excluir este lançamento?')) return;
        try {
            await base44.entities.ContaReceber.delete(id);
            setLista(prev => prev.filter(i => i.id !== id));
            setItemSelecionado(null);
            toast.success('Excluído!');
        } catch (e) {
            toast.error('Erro: ' + e.message);
        }
    };

    // Lista de P.O. únicos combinando contas a receber + materiais do acabamento
    const posContasReceber = lista.map(i => i.cliente).filter(Boolean);
    const posAcabamento = materiaisAcabamento.map(m => m.po).filter(Boolean);
    const pos = [...new Set([...posContasReceber, ...posAcabamento])].sort();

    // Materiais do acabamento com o P.O. selecionado
    const materiaisDoPoSelecionado = poSelecionado
        ? materiaisAcabamento.filter(m => String(m.po).trim() === String(poSelecionado).trim())
        : [];

    // Filtrar por mês e P.O.
    const filtrados = lista.filter(i => {
        const venc = i.data_vencimento ? i.data_vencimento.substring(0, 7) : '';
        // Se um P.O. está selecionado, ignorar filtro de mês
        const mesOk = poSelecionado || !mesSelecionado || venc === mesSelecionado;
        const poOk = !poSelecionado || String(i.cliente).trim() === String(poSelecionado).trim();
        return mesOk && poOk;
    });

    const totalAberto = filtrados.filter(i => i.status !== 'Paga').reduce((a, i) => a + (Number(i.valor) || 0), 0);
    const totalVencido = filtrados.filter(i => i.status === 'Vencida').reduce((a, i) => a + (Number(i.valor) || 0), 0);
    const totalPago = filtrados.filter(i => i.status === 'Paga').reduce((a, i) => a + (Number(i.valor_pago || i.valor) || 0), 0);

    const statusColor = (status) => {
        if (status === 'Paga') return 'text-green-700 font-bold';
        if (status === 'Vencida') return 'text-red-600 font-bold';
        return 'text-orange-600 font-bold';
    };
    const statusBg = (status, idx) => {
        if (status === 'Paga') return 'bg-green-50';
        if (status === 'Vencida') return 'bg-red-50';
        return idx % 2 === 0 ? 'bg-white' : 'bg-blue-50';
    };

    const diasAtraso = (venc) => {
        const hoje = new Date();
        const d = new Date(venc + 'T12:00:00');
        return Math.floor((hoje - d) / (1000 * 60 * 60 * 24));
    };

    return (
        <div className="min-h-screen bg-gray-300 flex flex-col text-xs select-none">
            {/* Header */}
            <div className="bg-blue-800 text-white px-4 py-2 flex items-center justify-between">
                <button onClick={() => navigate(createPageUrl('FluxoCaixa'))} className="flex items-center gap-1 hover:text-blue-200">
                    <ArrowLeft className="w-4 h-4" /> Voltar
                </button>
                <span className="text-xl font-extrabold tracking-wide">Contas a Receber</span>
                <span className="text-xs text-blue-200">Pressione Esc para Sair</span>
            </div>

            {/* Toolbar / Filtros */}
            <div className="bg-gray-200 border-b border-gray-400 px-3 py-2 flex flex-wrap items-center gap-3">
                <button onClick={() => { setForm({ ...FORM_VAZIO }); setShowForm(true); }}
                    className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded hover:bg-green-700 font-bold text-xs">
                    <Plus className="w-4 h-4" /> Novo Lançamento
                </button>
                <button onClick={carregar}
                    className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white rounded hover:bg-blue-700 text-xs">
                    <Search className="w-4 h-4" /> Atualizar
                </button>

                <div className="flex items-center gap-2 ml-2">
                    <span className="font-semibold text-gray-700">Buscar P.O.</span>
                    <Input value={buscaPO} onChange={e => setBuscaPO(e.target.value)}
                        placeholder="Número do P.O...." className="h-7 text-xs w-48" />
                    <button onClick={() => setPoSelecionado(buscaPO)}
                        className="px-2 py-1 bg-gray-400 text-white rounded hover:bg-gray-500 text-xs">P</button>
                    <button onClick={() => { setBuscaPO(''); setPoSelecionado(''); }}
                        className="px-2 py-1 bg-gray-300 rounded hover:bg-gray-400 text-xs">✕</button>
                </div>

                <div className="flex items-center gap-2 ml-2">
                    <span className="font-semibold text-gray-700">Mês</span>
                    <Input type="month" value={mesSelecionado} onChange={e => setMesSelecionado(e.target.value)}
                        className="h-7 text-xs w-36" />
                    <button onClick={() => setMesSelecionado('')}
                        className="px-2 py-1 bg-gray-300 rounded hover:bg-gray-400 text-xs">Todos</button>
                </div>

                {/* Legenda status */}
                <div className="ml-auto flex items-center gap-3 text-xs">
                    <span className="flex items-center gap-1"><span className="w-3 h-3 bg-green-500 inline-block rounded-sm"></span> Paga</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-3 bg-orange-400 inline-block rounded-sm"></span> Aberta</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-3 bg-red-500 inline-block rounded-sm"></span> Vencida</span>
                </div>
            </div>

            {/* P.O. selecionado */}
            {poSelecionado && (
                <div className="bg-blue-700 text-white text-center py-1 font-bold text-sm tracking-widest">
                    P.O.: {poSelecionado.toUpperCase()}
                </div>
            )}

            {/* Lista de P.O. rápida (se não selecionado) */}
            {!poSelecionado && pos.length > 0 && (
                <div className="bg-white border-b border-gray-300 px-3 py-1 flex flex-wrap gap-1">
                    {pos.filter(p => !buscaPO || p.toLowerCase().includes(buscaPO.toLowerCase())).map(p => (
                        <button key={p} onClick={() => { setPoSelecionado(p); setBuscaPO(p); }}
                            className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded hover:bg-blue-200 text-xs font-medium border border-blue-200">
                            {p}
                        </button>
                    ))}
                </div>
            )}

            {/* Tabela principal */}
            <div className="flex-1 overflow-auto bg-white">
                {carregando ? (
                    <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-gray-400" /></div>
                ) : (
                    <table className="w-full text-xs border-collapse" style={{ minWidth: '900px' }}>
                        <thead className="bg-blue-700 text-white sticky top-0 z-10">
                            <tr>
                                <th className="px-2 py-1 border-r border-blue-600 text-left w-8">Nº</th>
                                <th className="px-2 py-1 border-r border-blue-600 text-left">P.O.</th>
                                <th className="px-2 py-1 border-r border-blue-600 text-center w-20">Status</th>
                                <th className="px-2 py-1 border-r border-blue-600 text-center w-24">Vencimento</th>
                                <th className="px-2 py-1 border-r border-blue-600 text-center w-12">Dias</th>
                                <th className="px-2 py-1 border-r border-blue-600 text-center w-24">F. Pag.</th>
                                <th className="px-2 py-1 border-r border-blue-600 text-left">Descrição</th>
                                <th className="px-2 py-1 border-r border-blue-600 text-right w-24">Valor</th>
                                <th className="px-2 py-1 border-r border-blue-600 text-right w-24">Total Pago</th>
                                <th className="px-2 py-1 border-r border-blue-600 text-left w-28">Material</th>
                                <th className="px-2 py-1 text-center w-24">Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtrados.map((item, idx) => {
                                const dias = diasAtraso(item.data_vencimento);
                                const isSelected = itemSelecionado?.id === item.id;
                                return (
                                    <tr key={item.id}
                                        onClick={() => setItemSelecionado(isSelected ? null : item)}
                                        className={`cursor-pointer hover:bg-yellow-50 border-b border-gray-200 ${isSelected ? 'bg-yellow-100 outline outline-blue-400' : statusBg(item.status, idx)}`}>
                                        <td className="px-2 py-1 border-r border-gray-200 text-gray-400">{idx + 1}</td>
                                        <td className="px-2 py-1 border-r border-gray-200 font-semibold text-blue-800">{item.cliente}</td>
                                        <td className={`px-2 py-1 border-r border-gray-200 text-center ${statusColor(item.status)}`}>{item.status}</td>
                                        <td className="px-2 py-1 border-r border-gray-200 text-center">
                                            {item.data_vencimento ? new Date(item.data_vencimento + 'T12:00:00').toLocaleDateString('pt-BR') : '-'}
                                        </td>
                                        <td className={`px-2 py-1 border-r border-gray-200 text-center font-bold ${dias > 0 && item.status !== 'Paga' ? 'text-red-600' : 'text-gray-500'}`}>
                                            {item.status === 'Paga' ? '-' : dias}
                                        </td>
                                        <td className="px-2 py-1 border-r border-gray-200 text-center">{item.forma_pagamento}</td>
                                        <td className="px-2 py-1 border-r border-gray-200 max-w-[200px] truncate">{item.descricao}</td>
                                        <td className="px-2 py-1 border-r border-gray-200 text-right font-semibold">{fmt(item.valor)}</td>
                                        <td className="px-2 py-1 border-r border-gray-200 text-right text-green-700 font-semibold">{fmt(item.valor_pago || 0)}</td>
                                        <td className="px-2 py-1 border-r border-gray-200 truncate text-gray-500">{item.material || '-'}</td>
                                        <td className="px-2 py-1 text-center">
                                            <div className="flex gap-1 justify-center">
                                                {item.status !== 'Paga' && (
                                                    <button onClick={e => { e.stopPropagation(); setItemSelecionado(item); setValorBaixa(String(item.valor)); setShowBaixar(true); }}
                                                        className="px-1 py-0.5 bg-green-600 text-white rounded hover:bg-green-700 text-xs">Baixar</button>
                                                )}
                                                <button onClick={e => { e.stopPropagation(); handleExcluir(item.id); }}
                                                    className="px-1 py-0.5 bg-red-600 text-white rounded hover:bg-red-700 text-xs">🗑️</button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                            {filtrados.length === 0 && materiaisDoPoSelecionado.length === 0 && (
                                <tr>
                                    <td colSpan={11} className="py-10 text-center text-gray-400">
                                    {poSelecionado ? `Nenhum lançamento para P.O. "${poSelecionado}"` : 'Nenhum lançamento encontrado'}
                                    </td>
                                </tr>
                            )}

                            {/* Materiais do Acabamento com mesmo P.O. */}
                            {materiaisDoPoSelecionado.length > 0 && (
                                <>
                                    <tr>
                                        <td colSpan={11} className="bg-blue-900 text-white text-xs font-bold px-3 py-1">
                                            📦 MATERIAIS FINALIZADOS NO ACABAMENTO — P.O.: {poSelecionado}
                                        </td>
                                    </tr>
                                    {materiaisDoPoSelecionado.map((m, idx) => (
                                        <tr key={`acab-${m.id}`} className={idx % 2 === 0 ? 'bg-indigo-50' : 'bg-white'}>
                                            <td className="px-2 py-1 border-r border-gray-200 text-gray-400">{idx + 1}</td>
                                            <td className="px-2 py-1 border-r border-gray-200 font-semibold text-indigo-700">{m.po}</td>
                                            <td className="px-2 py-1 border-r border-gray-200 text-center">
                                                <span className="bg-indigo-100 text-indigo-700 px-1 rounded text-xs font-bold">Acabamento</span>
                                            </td>
                                            <td className="px-2 py-1 border-r border-gray-200 text-center text-gray-500">
                                                {m.created_date ? new Date(m.created_date).toLocaleDateString('pt-BR') : '-'}
                                            </td>
                                            <td className="px-2 py-1 border-r border-gray-200 text-center text-gray-400">-</td>
                                            <td className="px-2 py-1 border-r border-gray-200 text-center text-gray-400">{m.turno || '-'}</td>
                                            <td className="px-2 py-1 border-r border-gray-200 truncate max-w-[200px]">
                                                {m.material} — {m.chapas} chapas{m.m3_pacote ? ` / ${Number(m.m3_pacote).toFixed(3)} m³` : ''} — {m.qualidade}
                                            </td>
                                            <td className="px-2 py-1 border-r border-gray-200 text-right text-gray-500">
                                                {m.peso_kg ? `${Number(m.peso_kg).toLocaleString('pt-BR')} kg` : '-'}
                                            </td>
                                            <td className="px-2 py-1 border-r border-gray-200 text-right text-gray-400">-</td>
                                            <td className="px-2 py-1 border-r border-gray-200 text-gray-500">{m.lote || '-'}</td>
                                            <td className="px-2 py-1 text-center text-gray-400">—</td>
                                        </tr>
                                    ))}
                                </>
                            )}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Rodapé totais */}
            <div className="bg-gray-800 text-white grid grid-cols-4 text-sm font-bold border-t-2 border-gray-600">
                <div className="px-4 py-2 flex flex-col border-r border-gray-600">
                    <span className="text-xs font-normal text-gray-400">Total em Aberto</span>
                    <span className="text-blue-300 text-base">{fmt(totalAberto)}</span>
                </div>
                <div className="px-4 py-2 flex flex-col border-r border-gray-600">
                    <span className="text-xs font-normal text-gray-400">Total Vencido</span>
                    <span className="text-red-400 text-base">{fmt(totalVencido)}</span>
                </div>
                <div className="px-4 py-2 flex flex-col border-r border-gray-600">
                    <span className="text-xs font-normal text-gray-400">Total Pago</span>
                    <span className="text-green-400 text-base">{fmt(totalPago)}</span>
                </div>
                <div className="px-4 py-2 flex flex-col">
                    <span className="text-xs font-normal text-gray-400">Registros</span>
                    <span className="text-yellow-300 text-base">{filtrados.length}</span>
                </div>
            </div>

            {/* Dialog Novo Lançamento */}
            <Dialog open={showForm} onOpenChange={setShowForm}>
                <DialogContent className="max-w-lg">
                    <DialogHeader><DialogTitle>Novo Lançamento - Contas a Receber</DialogTitle></DialogHeader>
                    <div className="space-y-3 py-2">
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                               <label className="text-xs font-semibold text-gray-600 mb-1 block">P.O. (Ordem de Compra) *</label>
                               <Input value={form.cliente} onChange={e => set('cliente', e.target.value)} className="h-8 text-sm" placeholder="Número do P.O...." list="pos-list" />
                               <datalist id="pos-list">
                                   {pos.map(p => <option key={p} value={p} />)}
                               </datalist>
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">Status</label>
                                <Select value={form.status} onValueChange={v => set('status', v)}>
                                    <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Aberta">Aberta</SelectItem>
                                        <SelectItem value="Paga">Paga</SelectItem>
                                        <SelectItem value="Vencida">Vencida</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Descrição</label>
                            <Input value={form.descricao} onChange={e => set('descricao', e.target.value)} className="h-8 text-sm" placeholder="Ex: Venda compensado..." />
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                            <div>
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">Valor (R$) *</label>
                                <Input type="number" step="0.01" value={form.valor} onChange={e => set('valor', e.target.value)} className="h-8 text-sm" />
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">Vencimento *</label>
                                <Input type="date" value={form.data_vencimento} onChange={e => set('data_vencimento', e.target.value)} className="h-8 text-sm" />
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">F. Pagamento</label>
                                <Select value={form.forma_pagamento} onValueChange={v => set('forma_pagamento', v)}>
                                    <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="A PRAZO">A PRAZO</SelectItem>
                                        <SelectItem value="A VISTA">A VISTA</SelectItem>
                                        <SelectItem value="PIX">PIX</SelectItem>
                                        <SelectItem value="CHEQUE">CHEQUE</SelectItem>
                                        <SelectItem value="TRANSFERÊNCIA">TRANSFERÊNCIA</SelectItem>
                                        <SelectItem value="CARTÃO CRÉDITO">CARTÃO CRÉDITO</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">Parcela</label>
                                <div className="flex gap-1 items-center">
                                    <Input type="number" min="1" value={form.parcela} onChange={e => set('parcela', e.target.value)} className="h-8 text-sm w-16" />
                                    <span className="text-gray-500">de</span>
                                    <Input type="number" min="1" value={form.total_parcelas} onChange={e => set('total_parcelas', e.target.value)} className="h-8 text-sm w-16" />
                                </div>
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">Material</label>
                                <Input value={form.material} onChange={e => set('material', e.target.value)} className="h-8 text-sm" placeholder="Ex: Compensado..." />
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Observação</label>
                            <Input value={form.observacao} onChange={e => set('observacao', e.target.value)} className="h-8 text-sm" />
                        </div>
                    </div>
                    <div className="flex gap-2 pt-2">
                        <Button onClick={handleSalvar} disabled={salvando} className="bg-green-600 hover:bg-green-700 flex-1">
                            {salvando ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                            ✅ Salvar
                        </Button>
                        <Button onClick={() => setShowForm(false)} variant="destructive" className="flex-1">❌ Cancelar</Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Dialog Baixar */}
            <Dialog open={showBaixar} onOpenChange={setShowBaixar}>
                <DialogContent className="max-w-sm">
                    <DialogHeader><DialogTitle>Baixar Conta</DialogTitle></DialogHeader>
                    <div className="space-y-3 py-2">
                        <div className="text-sm text-gray-600">
                            <p><strong>P.O.:</strong> {itemSelecionado?.cliente}</p>
                            <p><strong>Valor:</strong> R$ {fmt(itemSelecionado?.valor)}</p>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Valor Recebido</label>
                            <Input type="number" step="0.01" value={valorBaixa} onChange={e => setValorBaixa(e.target.value)} className="h-8 text-sm" />
                        </div>
                    </div>
                    <div className="flex gap-2 pt-2">
                        <Button onClick={handleBaixar} className="bg-green-600 hover:bg-green-700 flex-1">✅ Confirmar Baixa</Button>
                        <Button onClick={() => setShowBaixar(false)} variant="destructive" className="flex-1">❌ Cancelar</Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}