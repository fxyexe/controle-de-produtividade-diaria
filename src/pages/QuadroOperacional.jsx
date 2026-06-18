import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft, Plus, Trash2, Save, Users, GripVertical } from 'lucide-react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { motion } from 'framer-motion';

const STATUS_CORES = {
  ativo: 'border-l-emerald-500 bg-white',
  ferias: 'border-l-amber-500 bg-amber-50/50',
  atestado: 'border-l-orange-500 bg-orange-50/50',
  afastado: 'border-l-red-500 bg-red-50/50',
  treinamento: 'border-l-blue-500 bg-blue-50/50',
  desligado: 'border-l-gray-400 bg-gray-100 opacity-60',
};

const STATUS_BADGE = {
  ativo: 'bg-emerald-100 text-emerald-700',
  ferias: 'bg-amber-100 text-amber-700',
  atestado: 'bg-orange-100 text-orange-700',
  afastado: 'bg-red-100 text-red-700',
  treinamento: 'bg-blue-100 text-blue-700',
  desligado: 'bg-gray-100 text-gray-500',
};

export default function QuadroOperacional() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const setorId = searchParams.get('setor');
  const dataParam = searchParams.get('data');
  const hoje = format(new Date(), 'yyyy-MM-dd');
  const [dataSelecionada, setDataSelecionada] = useState(dataParam || hoje);

  const [setores, setSetores] = useState([]);
  const [setorAtivo, setSetorAtivo] = useState(null);
  const [postos, setPostos] = useState([]);
  const [funcionarios, setFuncionarios] = useState([]);
  const [alocacoes, setAlocacoes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const u = localStorage.getItem('usuarioLogado');
    if (u) setUser(JSON.parse(u));
  }, []);

  const carregar = async () => {
    setLoading(true);
    try {
      const [s, p, f, a] = await Promise.all([
        base44.entities.Setor.list('ordem', 50),
        base44.entities.PostoTrabalho.list('ordem', 500),
        base44.entities.Funcionario.list('nome', 1000),
        base44.entities.Alocacao.filter({ data: dataSelecionada }, '', 2000),
      ]);
      setSetores(s.filter(x => x.ativo));
      setPostos(p);
      setFuncionarios(f);
      setAlocacoes(a);
      if (setorId) {
        const encontrado = s.find(x => x.id === setorId);
        if (encontrado) setSetorAtivo(encontrado);
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { carregar(); }, [dataSelecionada]);

  useEffect(() => {
    if (setorId) {
      const encontrado = setores.find(x => x.id === setorId);
      if (encontrado) setSetorAtivo(encontrado);
    }
  }, [setorId, setores]);

  const postosDoSetor = postos.filter(p => p.setor_id === setorAtivo?.id && p.ativo);
  const postosRaiz = postosDoSetor.filter(p => !p.parent_id).sort((a, b) => (a.ordem || 0) - (b.ordem || 0));

  const getFilhos = (parentId) => postosDoSetor.filter(p => p.parent_id === parentId).sort((a, b) => (a.ordem || 0) - (b.ordem || 0));

  const getAlocacao = (postoId) => {
    const aloc = alocacoes.find(a => a.posto_trabalho_id === postoId);
    if (!aloc) return null;
    return funcionarios.find(f => f.id === aloc.funcionario_id) || null;
  };

  const funcionariosNaoAlocados = funcionarios.filter(f => {
    if (f.setor_principal !== setorAtivo?.id && f.setor_principal) return false;
    if (f.status === 'desligado') return false;
    return !alocacoes.some(a => a.funcionario_id === f.id);
  });

  const handleDragEnd = async (result) => {
    if (!result.destination) return;
    const { draggableId, source, destination } = result;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const funcionarioId = draggableId.replace('func-', '');
    const funcionario = funcionarios.find(f => f.id === funcionarioId);
    if (!funcionario) return;

    const destPostoId = destination.droppableId;
    const sourcePostoId = source.droppableId;

    // Remover alocação anterior se existir
    const alocacaoAnterior = alocacoes.find(a => a.funcionario_id === funcionarioId && a.data === dataSelecionada);
    if (alocacaoAnterior) {
      await base44.entities.Alocacao.delete(alocacaoAnterior.id);
    }

    // Criar nova alocação
    const postoDestino = postos.find(p => p.id === destPostoId);
    const novaAlocacao = await base44.entities.Alocacao.create({
      funcionario_id: funcionarioId,
      posto_trabalho_id: destPostoId,
      data: dataSelecionada,
      funcao: postoDestino?.funcao || funcionario.funcao || '',
    });

    // Registrar histórico
    const postoOrigem = sourcePostoId !== 'nao-alocados' ? postos.find(p => p.id === sourcePostoId) : null;
    const setorOrigemNome = postoOrigem ? (setores.find(s => s.id === postoOrigem.setor_id)?.nome || '') : (funcionario.setor_principal ? setores.find(s => s.id === funcionario.setor_principal)?.nome || '' : '');
    const setorDestinoNome = setorAtivo?.nome || '';

    await base44.entities.HistoricoMovimentacao.create({
      funcionario_id: funcionarioId,
      nome_funcionario: funcionario.nome,
      usuario: user?.nome_completo || 'Sistema',
      data: dataSelecionada,
      hora: format(new Date(), 'HH:mm'),
      setor_origem: setorOrigemNome,
      setor_destino: setorDestinoNome,
      posto_origem: postoOrigem?.nome || '',
      posto_destino: postoDestino?.nome || '',
      funcao_origem: funcionario.funcao || '',
      funcao_destino: postoDestino?.funcao || funcionario.funcao || '',
    });

    setAlocacoes(prev => {
      const filtrado = prev.filter(a => !(a.funcionario_id === funcionarioId && a.data === dataSelecionada));
      return [...filtrado, novaAlocacao];
    });

    toast.success(`${funcionario.nome} movido para ${postoDestino?.nome || 'novo posto'}`);
  };

  const removerAlocacao = async (alocacaoId) => {
    await base44.entities.Alocacao.delete(alocacaoId);
    setAlocacoes(prev => prev.filter(a => a.id !== alocacaoId));
    toast.success('Funcionário removido do posto');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="min-h-screen bg-slate-100">
        {/* Header */}
        <div className="bg-white border-b shadow-sm sticky top-0 z-30">
          <div className="px-4 py-3 flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <button onClick={() => navigate(createPageUrl('RH'))} className="p-2 rounded-lg hover:bg-slate-100">
                <ArrowLeft className="w-5 h-5 text-slate-600" />
              </button>
              <div>
                <h1 className="text-lg font-bold text-slate-800">Quadro Operacional</h1>
                <div className="flex items-center gap-2 mt-0.5">
                  <input type="date" value={dataSelecionada} onChange={e => setDataSelecionada(e.target.value)}
                    className="text-xs border border-slate-200 rounded px-2 py-1 bg-slate-50" />
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <select value={setorAtivo?.id || ''} onChange={e => {
                const s = setores.find(x => x.id === e.target.value);
                setSetorAtivo(s || null);
              }} className="text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white font-medium text-slate-700">
                <option value="">Selecione um setor...</option>
                {setores.map(s => (
                  <option key={s.id} value={s.id}>{s.nome}</option>
                ))}
              </select>
              <button onClick={() => navigate(createPageUrl('CadastroFuncionario'))}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-all">
                <Plus className="w-4 h-4" /> Funcionário
              </button>
            </div>
          </div>
        </div>

        {!setorAtivo ? (
          <div className="max-w-4xl mx-auto px-4 py-12">
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
              <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h2 className="text-xl font-bold text-slate-700 mb-2">Selecione um setor</h2>
              <p className="text-slate-500 mb-6">Escolha um setor para visualizar o quadro operacional</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-w-2xl mx-auto">
                {setores.map(s => (
                  <button key={s.id} onClick={() => setSetorAtivo(s)}
                    className="px-4 py-3 bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 rounded-xl text-sm font-semibold text-slate-700 hover:text-indigo-700 transition-all">
                    {s.nome}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="px-4 py-4">
            <div className="flex gap-4" style={{ minHeight: '70vh' }}>
              {/* Coluna de Funcionários Não Alocados */}
              <Droppable droppableId="nao-alocados">
                {(provided, snapshot) => (
                  <div ref={provided.innerRef} {...provided.droppableProps}
                    className={`w-60 shrink-0 bg-white rounded-xl border-2 ${snapshot.isDraggingOver ? 'border-indigo-400 bg-indigo-50' : 'border-dashed border-slate-300'} p-3`}>
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                      <Users className="w-3 h-3" /> Disponíveis ({funcionariosNaoAlocados.length})
                    </h3>
                    <div className="space-y-1.5 max-h-[calc(100vh-200px)] overflow-y-auto">
                      {funcionariosNaoAlocados.map((f, i) => (
                        <Draggable key={f.id} draggableId={`func-${f.id}`} index={i}>
                          {(provided, snapshot) => (
                            <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps}
                              className={`px-3 py-2 rounded-lg border-l-4 cursor-grab active:cursor-grabbing text-sm transition-all ${STATUS_CORES[f.status] || STATUS_CORES.ativo} ${snapshot.isDragging ? 'shadow-lg scale-105' : 'shadow-sm'}`}>
                              <p className="font-semibold text-slate-800 text-xs">{f.nome}</p>
                              <p className="text-xs text-slate-500">{f.funcao || '—'}</p>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                    {funcionariosNaoAlocados.length === 0 && (
                      <p className="text-xs text-slate-400 text-center py-6">Todos alocados</p>
                    )}
                  </div>
                )}
              </Droppable>

              {/* Quadro de Postos */}
              <div className="flex-1 overflow-x-auto">
                <div className="flex gap-4" style={{ minWidth: 'max-content' }}>
                  {postosRaiz.map(postoRaiz => {
                    const filhos = getFilhos(postoRaiz.id);
                    return (
                      <div key={postoRaiz.id} className="w-72 shrink-0">
                        {/* Posto Raiz (Rolo, Máquina, etc) */}
                        <div className="bg-gradient-to-r from-slate-800 to-slate-700 text-white rounded-xl px-4 py-3 mb-3 shadow-md">
                          <div className="flex items-center gap-2">
                            <GripVertical className="w-4 h-4 text-slate-400" />
                            <h3 className="font-bold text-sm">{postoRaiz.nome}</h3>
                          </div>
                        </div>

                        {/* Sub-postos (Esquadros, Passadeira, etc) */}
                        {filhos.map(filho => {
                          const netos = getFilhos(filho.id);
                          const isSlotLeaf = netos.length === 0 && !!filho.funcao;
                          const alocacao = isSlotLeaf ? getAlocacao(filho.id) : null;

                          if (isSlotLeaf) {
                            // Slot folha (Montador, Ajudante) - droppable
                            return (
                              <Droppable key={filho.id} droppableId={filho.id}>
                                {(provided, snapshot) => (
                                  <div ref={provided.innerRef} {...provided.droppableProps}
                                    className={`mb-2 rounded-xl border-2 transition-all ${snapshot.isDraggingOver ? 'border-indigo-400 bg-indigo-50' : 'border-slate-200 bg-white'} ${alocacao ? 'border-solid' : 'border-dashed'}`}>
                                    <div className="px-3 py-2 border-b border-slate-100 bg-slate-50 rounded-t-xl">
                                      <p className="text-xs font-semibold text-slate-600">{filho.nome}</p>
                                    </div>
                                    <div className="p-2 min-h-[60px]">
                                      {alocacao ? (
                                        <div className={`px-3 py-2 rounded-lg border-l-4 ${STATUS_CORES[alocacao.status] || STATUS_CORES.ativo} relative group`}>
                                          <p className="font-semibold text-slate-800 text-xs">{alocacao.nome}</p>
                                          <p className="text-xs text-slate-500">{alocacao.funcao || filho.funcao}</p>
                                          <button onClick={() => removerAlocacao(alocacoes.find(a => a.posto_trabalho_id === filho.id)?.id)}
                                            className="absolute top-1 right-1 p-1 rounded hover:bg-red-100 text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Trash2 className="w-3 h-3" />
                                          </button>
                                        </div>
                                      ) : (
                                        <p className="text-xs text-slate-400 text-center py-2">Arraste aqui</p>
                                      )}
                                      {provided.placeholder}
                                    </div>
                                  </div>
                                )}
                              </Droppable>
                            );
                          }

                          // Sub-posto com netos (Esquadro 1 com Montador/Ajudante)
                          return (
                            <div key={filho.id} className="mb-3 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                              <div className="px-3 py-2 bg-indigo-50 border-b border-indigo-100">
                                <p className="text-xs font-bold text-indigo-700">{filho.nome}</p>
                              </div>
                              <div className="p-2 space-y-1">
                                {netos.map(neto => {
                                  const alocNeto = getAlocacao(neto.id);
                                  return (
                                    <Droppable key={neto.id} droppableId={neto.id}>
                                      {(provided, snapshot) => (
                                        <div ref={provided.innerRef} {...provided.droppableProps}
                                          className={`rounded-lg border-2 transition-all min-h-[58px] ${snapshot.isDraggingOver ? 'border-indigo-400 bg-indigo-50' : 'border-slate-100 bg-slate-50'} ${alocNeto ? 'border-solid' : 'border-dashed'}`}>
                                          <div className="px-2 py-1">
                                            <span className="text-[10px] font-semibold text-slate-400 uppercase">{neto.nome}</span>
                                          </div>
                                          <div className="px-2 pb-2">
                                            {alocNeto ? (
                                              <div className={`px-2 py-1.5 rounded-lg border-l-4 ${STATUS_CORES[alocNeto.status] || STATUS_CORES.ativo} relative group`}>
                                                <p className="font-semibold text-slate-800 text-xs">{alocNeto.nome}</p>
                                                <button onClick={() => removerAlocacao(alocacoes.find(a => a.posto_trabalho_id === neto.id)?.id)}
                                                  className="absolute top-0.5 right-0.5 p-0.5 rounded hover:bg-red-100 text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity">
                                                  <Trash2 className="w-3 h-3" />
                                                </button>
                                              </div>
                                            ) : (
                                              <p className="text-xs text-slate-300 text-center py-1">—</p>
                                            )}
                                            {provided.placeholder}
                                          </div>
                                        </div>
                                      )}
                                    </Droppable>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                  {postosRaiz.length === 0 && (
                    <div className="text-center py-16 text-slate-400 w-full">
                      <p className="text-lg font-semibold mb-2">Nenhum posto configurado</p>
                      <p className="text-sm">Configure os postos de trabalho para este setor</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DragDropContext>
  );
}