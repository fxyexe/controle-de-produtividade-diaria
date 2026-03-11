import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { Loader2, Plus, Package, Trash2, Edit2, Check, Camera, FileText, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import ImportarFolhaFoto from './ImportarFolhaFoto';
import FolhaSemanaPrint from './FolhaSemanaPrint';

function calcContainers(pacotesFeitos, chCx, cxPorContainer) {
    if (!chCx || !cxPorContainer) return { containersCompletos: 0, caixasNoContainer: 0 };
    const caixasFeitas = Math.floor(pacotesFeitos); // 1 pacote = 1 caixa neste contexto
    const containersCompletos = Math.floor(caixasFeitas / cxPorContainer);
    const caixasNoContainer = caixasFeitas % cxPorContainer;
    return { containersCompletos, caixasNoContainer };
}

const PEDIDO_VAZIO = {
    cliente: '', pedido: '', qualidade: 'C+C', espessura: '', camadas: '',
    ch_cx: '', n_cx: '', t_chapa: '', cx_por_container: '',
    n_container: '', observacoes: '', dimensao: '', data: ''
};

export default function PainelSemanal({ onSelecionarPedido, pedidoSelecionadoId }) {
    const [semanas, setSemanas] = useState([]);
    const [semanaSelecionada, setSemanaSelecionada] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showNovasemana, setShowNovaSemana] = useState(false);
    const [showNovoPedido, setShowNovoPedido] = useState(false);
    const [editandoPedido, setEditandoPedido] = useState(null);
    const [novaSemana, setNovaSemana] = useState({ numero_semana: '', descricao: '', data_inicio: '', data_fim: '' });
    const [formPedido, setFormPedido] = useState({ ...PEDIDO_VAZIO });
    const [salvando, setSalvando] = useState(false);
    const [showImportarFoto, setShowImportarFoto] = useState(false);
    const [showFolhaSemana, setShowFolhaSemana] = useState(false);
    const [showConfirmDelete, setShowConfirmDelete] = useState(false);
    const [user, setUser] = useState(null);

    useEffect(() => {
        carregarSemanas();
        carregarUsuario();
    }, []);

    const carregarUsuario = async () => {
        const usuarioLogado = localStorage.getItem('usuarioLogado');
        if (usuarioLogado) {
            setUser(JSON.parse(usuarioLogado));
        }
    };

    const carregarSemanas = async () => {
        setLoading(true);
        try {
            const data = await base44.entities['SemanaProdução'].list('-numero_semana');
            setSemanas(data);
            if (data.length > 0 && !semanaSelecionada) {
                setSemanaSelecionada(data[0]);
            }
        } catch (e) {
            toast.error('Erro ao carregar semanas');
        }
        setLoading(false);
    };

    const criarSemana = async () => {
        if (!novaSemana.numero_semana) { toast.error('Informe o número da semana'); return; }
        setSalvando(true);
        try {
            const criada = await base44.entities['SemanaProdução'].create({
                ...novaSemana,
                numero_semana: Number(novaSemana.numero_semana),
                pedidos: [],
                ativa: true
            });
            setSemanas(prev => [criada, ...prev]);
            setSemanaSelecionada(criada);
            setShowNovaSemana(false);
            setNovaSemana({ numero_semana: '', descricao: '', data_inicio: '', data_fim: '' });
            toast.success('Semana criada!');
        } catch (e) {
            toast.error('Erro: ' + e.message);
        }
        setSalvando(false);
    };

    const salvarPedido = async () => {
        if (!formPedido.pedido || !formPedido.cliente) { toast.error('Informe cliente e pedido'); return; }
        if (!semanaSelecionada) return;
        setSalvando(true);
        try {
            let pedidosAtualizados;
            if (editandoPedido) {
                pedidosAtualizados = (semanaSelecionada.pedidos || []).map(p =>
                    p.id === editandoPedido.id ? { ...editandoPedido, ...formPedido, espessura: Number(formPedido.espessura), camadas: Number(formPedido.camadas), ch_cx: Number(formPedido.ch_cx), n_cx: Number(formPedido.n_cx), t_chapa: Number(formPedido.t_chapa), cx_por_container: Number(formPedido.cx_por_container) } : p
                );
            } else {
                const novoPedido = {
                    ...formPedido,
                    id: Date.now().toString(),
                    espessura: Number(formPedido.espessura),
                    camadas: Number(formPedido.camadas),
                    ch_cx: Number(formPedido.ch_cx),
                    n_cx: Number(formPedido.n_cx),
                    t_chapa: Number(formPedido.t_chapa),
                    cx_por_container: Number(formPedido.cx_por_container),
                    pacotes_feitos: 0,
                    concluido: false
                };
                pedidosAtualizados = [...(semanaSelecionada.pedidos || []), novoPedido];
            }

            const atualizada = await base44.entities['SemanaProdução'].update(semanaSelecionada.id, { pedidos: pedidosAtualizados });
            setSemanaSelecionada(atualizada);
            setSemanas(prev => prev.map(s => s.id === atualizada.id ? atualizada : s));
            setShowNovoPedido(false);
            setEditandoPedido(null);
            setFormPedido({ ...PEDIDO_VAZIO });
            toast.success(editandoPedido ? 'Pedido atualizado!' : 'Pedido adicionado!');
        } catch (e) {
            toast.error('Erro: ' + e.message);
        }
        setSalvando(false);
    };

    const removerPedido = async (pedidoId) => {
        if (!semanaSelecionada) return;
        const pedidosAtualizados = (semanaSelecionada.pedidos || []).filter(p => p.id !== pedidoId);
        try {
            const atualizada = await base44.entities['SemanaProdução'].update(semanaSelecionada.id, { pedidos: pedidosAtualizados });
            setSemanaSelecionada(atualizada);
            setSemanas(prev => prev.map(s => s.id === atualizada.id ? atualizada : s));
            toast.success('Pedido removido');
        } catch (e) {
            toast.error('Erro ao remover');
        }
    };

    const abrirEditarPedido = (pedido) => {
        setEditandoPedido(pedido);
        setFormPedido({
            cliente: pedido.cliente || '',
            pedido: pedido.pedido || '',
            qualidade: pedido.qualidade || 'C+C',
            espessura: pedido.espessura || '',
            camadas: pedido.camadas || '',
            ch_cx: pedido.ch_cx || '',
            n_cx: pedido.n_cx || '',
            t_chapa: pedido.t_chapa || '',
            cx_por_container: pedido.cx_por_container || '',
            n_container: pedido.n_container || '',
            observacoes: pedido.observacoes || '',
            dimensao: pedido.dimensao || '',
            data: pedido.data || ''
        });
        setShowNovoPedido(true);
    };

    const setF = (field, value) => setFormPedido(prev => ({ ...prev, [field]: value }));

    const excluirSemana = async () => {
        if (!semanaSelecionada) return;
        setSalvando(true);
        try {
            await base44.entities['SemanaProdução'].delete(semanaSelecionada.id);
            setSemanas(prev => prev.filter(s => s.id !== semanaSelecionada.id));
            setSemanaSelecionada(semanas.length > 1 ? semanas[0] : null);
            setShowConfirmDelete(false);
            toast.success('Semana excluída com sucesso!');
        } catch (e) {
            toast.error('Erro ao excluir semana: ' + e.message);
        }
        setSalvando(false);
    };

    if (loading) return (
        <div className="flex items-center justify-center h-32">
            <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
        </div>
    );

    return (
        <div className="flex flex-col h-full bg-gray-50 border-r border-gray-300" style={{ width: 380, minWidth: 320 }}>
            {/* Header */}
            <div className="bg-blue-700 text-white px-3 py-2 flex items-center justify-between">
                <span className="font-bold text-sm">📅 Controle Semanal</span>
                <div className="flex gap-1">
                    {semanaSelecionada && (
                        <>
                            <button onClick={() => setShowFolhaSemana(true)}
                                className="bg-green-500 text-white text-xs px-2 py-1 rounded font-bold hover:bg-green-400 flex items-center gap-1">
                                <FileText className="w-3 h-3" /> Semana de Produção
                            </button>
                            <button onClick={() => setShowImportarFoto(true)}
                                className="bg-yellow-400 text-yellow-900 text-xs px-2 py-1 rounded font-bold hover:bg-yellow-300 flex items-center gap-1">
                                <Camera className="w-3 h-3" /> Foto
                            </button>
                        </>
                    )}
                    <button onClick={() => setShowNovaSemana(true)}
                        className="bg-white text-blue-700 text-xs px-2 py-1 rounded font-bold hover:bg-blue-50 flex items-center gap-1">
                        <Plus className="w-3 h-3" /> Nova Semana
                    </button>
                </div>
            </div>

            {/* Seletor de semana */}
            <div className="p-2 bg-white border-b border-gray-200">
                <div className="flex gap-2">
                    <select
                        className="flex-1 text-xs border rounded px-2 py-1.5 bg-white"
                        value={semanaSelecionada?.id || ''}
                        onChange={e => {
                            const s = semanas.find(s => s.id === e.target.value);
                            setSemanaSelecionada(s || null);
                        }}
                    >
                        {semanas.map(s => (
                            <option key={s.id} value={s.id}>
                                Semana {s.numero_semana}{s.descricao ? ` - ${s.descricao}` : ''}
                            </option>
                        ))}
                    </select>
                    {user?.tipo === 'admin' && semanaSelecionada && (
                        <button
                            onClick={() => setShowConfirmDelete(true)}
                            className="px-2 py-1 bg-red-600 text-white rounded hover:bg-red-700 flex items-center gap-1"
                        >
                            <Trash2 className="w-3 h-3" />
                        </button>
                    )}
                </div>
            </div>

            {/* Lista de pedidos */}
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
                {semanaSelecionada ? (
                    <>
                        {(semanaSelecionada.pedidos || []).length === 0 && (
                            <div className="text-center text-gray-400 text-xs py-6">
                                Nenhum pedido nesta semana.<br />Clique em "+" para adicionar.
                            </div>
                        )}
                        {pedidoSelecionadoId && !semanaSelecionada.pedidos?.find(p => p.id === pedidoSelecionadoId) && (
                            <div className="text-center text-gray-400 text-xs py-6">Pedido não encontrado nesta semana.</div>
                        )}
                        {(pedidoSelecionadoId
                            ? (semanaSelecionada.pedidos || []).filter(p => p.id === pedidoSelecionadoId)
                            : (semanaSelecionada.pedidos || [])
                        ).map(pedido => {
                            const selecionado = pedidoSelecionadoId === pedido.id;
                            const { containersCompletos, caixasNoContainer } = calcContainers(
                                pedido.pacotes_feitos || 0,
                                pedido.ch_cx,
                                pedido.cx_por_container
                            );
                            const totalCx = pedido.n_cx || 0;
                            const caixasFeitas = pedido.pacotes_feitos || 0;
                            const concluido = pedido.concluido || caixasFeitas >= totalCx && totalCx > 0;
                            const progresso = totalCx > 0 ? Math.min((caixasFeitas / totalCx) * 100, 100) : 0;

                            return (
                                <div
                                    key={pedido.id}
                                    onClick={() => onSelecionarPedido && onSelecionarPedido(pedido, semanaSelecionada)}
                                    className={`rounded-lg border-2 p-2.5 cursor-pointer transition-all select-none ${
                                        concluido
                                            ? 'border-blue-800 bg-blue-900 text-white'
                                            : selecionado
                                            ? 'border-yellow-400 bg-yellow-50 shadow-md'
                                            : 'border-gray-200 bg-white hover:border-yellow-300 hover:bg-yellow-50'
                                    }`}
                                >
                                    {/* Linha 1: cliente + pedido + status */}
                                    <div className="flex items-center justify-between mb-1">
                                        <div className="flex items-center gap-1.5">
                                            <span className={`font-bold text-sm ${concluido ? 'text-white' : 'text-gray-800'}`}>
                                                {pedido.cliente}
                                            </span>
                                            <span className={`text-xs px-1.5 py-0.5 rounded font-mono ${concluido ? 'bg-blue-700 text-blue-100' : 'bg-gray-100 text-gray-600'}`}>
                                                #{pedido.pedido}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            {concluido && (
                                                <span className="flex items-center gap-1 text-xs text-blue-200 font-bold">
                                                    <Check className="w-3.5 h-3.5" /> OK
                                                </span>
                                            )}
                                            <button onClick={e => { e.stopPropagation(); abrirEditarPedido(pedido); }}
                                                className={`p-0.5 rounded hover:bg-black/10 ${concluido ? 'text-blue-200' : 'text-gray-400'}`}>
                                                <Edit2 className="w-3 h-3" />
                                            </button>
                                            <button onClick={e => { e.stopPropagation(); removerPedido(pedido.id); }}
                                                className={`p-0.5 rounded hover:bg-black/10 ${concluido ? 'text-red-300' : 'text-red-400'}`}>
                                                <Trash2 className="w-3 h-3" />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Linha 2: detalhes */}
                                    <div className={`text-xs mb-1.5 flex flex-wrap gap-x-3 gap-y-0.5 ${concluido ? 'text-blue-200' : 'text-gray-500'}`}>
                                        {pedido.espessura && <span>Esp: <b>{pedido.espessura}mm</b></span>}
                                        {pedido.qualidade && <span>{pedido.qualidade}</span>}
                                        {pedido.dimensao && <span>{pedido.dimensao}</span>}
                                        {pedido.ch_cx && <span>Ch/Cx: <b>{pedido.ch_cx}</b></span>}
                                        {pedido.cx_por_container && <span>Cx/Cont: <b>{pedido.cx_por_container}</b></span>}
                                    </div>

                                    {/* Progresso */}
                                    <div className="mb-1.5">
                                        <div className="flex justify-between text-xs mb-0.5">
                                            <span className={concluido ? 'text-blue-200' : 'text-gray-500'}>
                                                {caixasFeitas}/{totalCx} cx
                                            </span>
                                            <span className={concluido ? 'text-blue-200' : 'text-gray-500'}>
                                                {progresso.toFixed(0)}%
                                            </span>
                                        </div>
                                        <div className={`h-1.5 rounded-full ${concluido ? 'bg-blue-700' : 'bg-gray-200'}`}>
                                            <div
                                                className={`h-full rounded-full transition-all ${concluido ? 'bg-blue-300' : selecionado ? 'bg-yellow-500' : 'bg-green-500'}`}
                                                style={{ width: `${progresso}%` }}
                                            />
                                        </div>
                                    </div>

                                    {/* Containers */}
                                    {pedido.cx_por_container > 0 && (
                                        <div className={`flex items-center gap-2 text-xs ${concluido ? 'text-blue-200' : 'text-gray-500'}`}>
                                            <Package className="w-3 h-3" />
                                            <span>{containersCompletos} container{containersCompletos !== 1 ? 's' : ''} completo{containersCompletos !== 1 ? 's' : ''}</span>
                                            {caixasNoContainer > 0 && (
                                                <span className={`px-1.5 py-0.5 rounded text-xs ${concluido ? 'bg-blue-700 text-blue-100' : 'bg-orange-100 text-orange-700'}`}>
                                                    +{caixasNoContainer} cx no container atual
                                                </span>
                                            )}
                                        </div>
                                    )}

                                    {/* Observações */}
                                    {pedido.observacoes && (
                                        <div className={`text-xs mt-1 italic ${concluido ? 'text-blue-300' : 'text-gray-400'}`}>
                                            📝 {pedido.observacoes}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </>
                ) : (
                    <div className="text-center text-gray-400 text-xs py-6">Nenhuma semana selecionada</div>
                )}
            </div>

            {/* Botão adicionar pedido */}
            {semanaSelecionada && (
                <div className="p-2 border-t border-gray-200 bg-white">
                    <button
                        onClick={() => { setEditandoPedido(null); setFormPedido({ ...PEDIDO_VAZIO }); setShowNovoPedido(true); }}
                        className="w-full py-1.5 text-xs bg-green-600 text-white rounded font-bold hover:bg-green-700 flex items-center justify-center gap-1"
                    >
                        <Plus className="w-3 h-3" /> Adicionar Pedido
                    </button>
                </div>
            )}

            {/* Dialog Folha de Semana de Produção */}
            <Dialog open={showFolhaSemana} onOpenChange={setShowFolhaSemana}>
                <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={() => {
                                        const currentIndex = semanas.findIndex(s => s.id === semanaSelecionada?.id);
                                        if (currentIndex < semanas.length - 1) {
                                            setSemanaSelecionada(semanas[currentIndex + 1]);
                                        }
                                    }}
                                    disabled={!semanaSelecionada || semanas.findIndex(s => s.id === semanaSelecionada?.id) === semanas.length - 1}
                                    className="flex items-center gap-1 px-2 py-1.5 bg-gray-600 text-white rounded text-xs font-bold hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    ← Anterior
                                </button>
                                <span>Folha de Produção Semanal</span>
                                <button
                                    onClick={() => {
                                        const currentIndex = semanas.findIndex(s => s.id === semanaSelecionada?.id);
                                        if (currentIndex > 0) {
                                            setSemanaSelecionada(semanas[currentIndex - 1]);
                                        }
                                    }}
                                    disabled={!semanaSelecionada || semanas.findIndex(s => s.id === semanaSelecionada?.id) === 0}
                                    className="flex items-center gap-1 px-2 py-1.5 bg-gray-600 text-white rounded text-xs font-bold hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Próxima →
                                </button>
                            </div>
                            <button
                                onClick={() => window.print()}
                                className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white rounded text-xs font-bold hover:bg-blue-700 mr-8"
                            >
                                <Printer className="w-3 h-3" /> Imprimir
                            </button>
                        </DialogTitle>
                    </DialogHeader>
                    <FolhaSemanaPrint
                        semana={semanaSelecionada}
                        onSelecionarPedido={(pedido, semana) => {
                            onSelecionarPedido && onSelecionarPedido(pedido, semana);
                        }}
                        pedidoSelecionadoId={pedidoSelecionadoId}
                    />
                </DialogContent>
            </Dialog>

            {/* Importar Folha por Foto */}
            {showImportarFoto && semanaSelecionada && (
                <ImportarFolhaFoto
                    semanaId={semanaSelecionada.id}
                    semanaAtual={semanaSelecionada}
                    onSemanaAtualizada={(atualizada) => {
                        setSemanaSelecionada(atualizada);
                        setSemanas(prev => prev.map(s => s.id === atualizada.id ? atualizada : s));
                        carregarSemanas();
                    }}
                    onClose={() => setShowImportarFoto(false)}
                />
            )}

            {/* Dialog Nova Semana */}
            <Dialog open={showNovasemana} onOpenChange={setShowNovaSemana}>
                <DialogContent className="max-w-sm">
                    <DialogHeader><DialogTitle>Nova Semana de Produção</DialogTitle></DialogHeader>
                    <div className="space-y-3 py-2">
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Nº da Semana *</label>
                            <Input type="number" value={novaSemana.numero_semana} onChange={e => setNovaSemana(p => ({ ...p, numero_semana: e.target.value }))} placeholder="Ex: 8" className="h-8 text-sm" />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Descrição</label>
                            <Input value={novaSemana.descricao} onChange={e => setNovaSemana(p => ({ ...p, descricao: e.target.value }))} placeholder="Ex: 16/02 a 20/02" className="h-8 text-sm" />
                        </div>
                        <div className="flex gap-2">
                            <div className="flex-1">
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">Data Início</label>
                                <Input type="date" value={novaSemana.data_inicio} onChange={e => setNovaSemana(p => ({ ...p, data_inicio: e.target.value }))} className="h-8 text-xs" />
                            </div>
                            <div className="flex-1">
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">Data Fim</label>
                                <Input type="date" value={novaSemana.data_fim} onChange={e => setNovaSemana(p => ({ ...p, data_fim: e.target.value }))} className="h-8 text-xs" />
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowNovaSemana(false)}>Cancelar</Button>
                        <Button onClick={criarSemana} disabled={salvando} className="bg-blue-600 hover:bg-blue-700">
                            {salvando && <Loader2 className="w-3 h-3 mr-1 animate-spin" />} Criar
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Dialog Confirmar Exclusão */}
            <Dialog open={showConfirmDelete} onOpenChange={setShowConfirmDelete}>
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Excluir Semana</DialogTitle>
                        <DialogDescription>
                            Tem certeza que deseja excluir a Semana {semanaSelecionada?.numero_semana}? 
                            Esta ação é permanente e não pode ser desfeita.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowConfirmDelete(false)} disabled={salvando}>
                            Cancelar
                        </Button>
                        <Button onClick={excluirSemana} disabled={salvando} className="bg-red-600 hover:bg-red-700">
                            {salvando && <Loader2 className="w-3 h-3 mr-1 animate-spin" />} Excluir
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Dialog Novo Pedido */}
            <Dialog open={showNovoPedido} onOpenChange={v => { setShowNovoPedido(v); if (!v) { setEditandoPedido(null); setFormPedido({ ...PEDIDO_VAZIO }); } }}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>{editandoPedido ? 'Editar Pedido' : 'Novo Pedido'}</DialogTitle>
                    </DialogHeader>
                    <div className="grid grid-cols-2 gap-3 py-2">
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Cliente *</label>
                            <Input value={formPedido.cliente} onChange={e => setF('cliente', e.target.value)} className="h-8 text-sm" placeholder="Ex: PLAUT" />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Pedido / OP *</label>
                            <Input value={formPedido.pedido} onChange={e => setF('pedido', e.target.value)} className="h-8 text-sm" placeholder="Ex: 7489" />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Qualidade</label>
                            <Input value={formPedido.qualidade} onChange={e => setF('qualidade', e.target.value)} className="h-8 text-sm" placeholder="C+C" />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Dimensão</label>
                            <Input value={formPedido.dimensao} onChange={e => setF('dimensao', e.target.value)} className="h-8 text-sm" placeholder="2440x1220mm" />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Data</label>
                            <Input value={formPedido.data} onChange={e => setF('data', e.target.value)} className="h-8 text-sm" placeholder="04/01" />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Espessura (mm)</label>
                            <Input type="number" value={formPedido.espessura} onChange={e => setF('espessura', e.target.value)} className="h-8 text-sm" placeholder="9" />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Camadas</label>
                            <Input type="number" value={formPedido.camadas} onChange={e => setF('camadas', e.target.value)} className="h-8 text-sm" placeholder="5" />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Ch/Cx (chapas/caixa)</label>
                            <Input type="number" value={formPedido.ch_cx} onChange={e => setF('ch_cx', e.target.value)} className="h-8 text-sm" placeholder="100" />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Nº Caixas total</label>
                            <Input type="number" value={formPedido.n_cx} onChange={e => setF('n_cx', e.target.value)} className="h-8 text-sm" placeholder="180" />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">T. Chapa</label>
                            <Input type="number" value={formPedido.t_chapa} onChange={e => setF('t_chapa', e.target.value)} className="h-8 text-sm" placeholder="18000" />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Caixas/Container</label>
                            <Input type="number" value={formPedido.cx_por_container} onChange={e => setF('cx_por_container', e.target.value)} className="h-8 text-sm" placeholder="18" />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Nº Container(s)</label>
                            <Input value={formPedido.n_container} onChange={e => setF('n_container', e.target.value)} className="h-8 text-sm" placeholder="10 HC" />
                        </div>
                        <div className="col-span-2">
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Observações</label>
                            <Input value={formPedido.observacoes} onChange={e => setF('observacoes', e.target.value)} className="h-8 text-sm" placeholder="FSC PINUS ATENÇÃO JANELA..." />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => { setShowNovoPedido(false); setEditandoPedido(null); setFormPedido({ ...PEDIDO_VAZIO }); }}>Cancelar</Button>
                        <Button onClick={salvarPedido} disabled={salvando} className="bg-green-600 hover:bg-green-700">
                            {salvando && <Loader2 className="w-3 h-3 mr-1 animate-spin" />} {editandoPedido ? 'Salvar' : 'Adicionar'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}