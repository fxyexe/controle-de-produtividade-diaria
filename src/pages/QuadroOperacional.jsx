import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { 
  ArrowLeft, Trash2, Users, GripVertical, 
  Calendar, ChevronRight, Factory, Wind, 
  Cog, Truck, Shield, ClipboardCheck, Flame, 
  Warehouse, Brush, Wrench, Monitor, DoorOpen,
  Briefcase, LayoutGrid, UserPlus, Layers
} from 'lucide-react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';

const STATUS_CORES = {
  ativo: 'border-l-emerald-500 bg-white',
  ferias: 'border-l-amber-500 bg-amber-50/50',
  atestado: 'border-l-orange-500 bg-orange-50/50',
  afastado: 'border-l-red-500 bg-red-50/50',
  treinamento: 'border-l-blue-500 bg-blue-50/50',
  desligado: 'border-l-gray-400 bg-gray-100 opacity-60',
};

const ICONES_SETOR = {
  'Colagem Dia': { icon: Layers, bar: 'bg-amber-500', text: 'text-amber-700' },
  'Colagem Noite': { icon: Layers, bar: 'bg-amber-600', text: 'text-amber-800' },
  'Acabamento Dia': { icon: Brush, bar: 'bg-emerald-500', text: 'text-emerald-700' },
  'Acabamento Noite': { icon: Brush, bar: 'bg-emerald-600', text: 'text-emerald-800' },
  'Laminadora Dia': { icon: Factory, bar: 'bg-blue-500', text: 'text-blue-700' },
  'Laminadora Noite': { icon: Factory, bar: 'bg-blue-600', text: 'text-blue-800' },
  'Secador': { icon: Wind, bar: 'bg-sky-500', text: 'text-sky-700' },
  'Almoxarifado': { icon: Warehouse, bar: 'bg-violet-500', text: 'text-violet-700' },
  'Caldeira': { icon: Flame, bar: 'bg-red-500', text: 'text-red-700' },
  'Expedição': { icon: Truck, bar: 'bg-teal-500', text: 'text-teal-700' },
  'Limpeza': { icon: Brush, bar: 'bg-cyan-500', text: 'text-cyan-700' },
  'Manutenção': { icon: Wrench, bar: 'bg-slate-500', text: 'text-slate-700' },
  'PCP': { icon: Monitor, bar: 'bg-indigo-500', text: 'text-indigo-700' },
  'Portaria': { icon: DoorOpen, bar: 'bg-stone-500', text: 'text-stone-700' },
  'Qualidade': { icon: ClipboardCheck, bar: 'bg-rose-500', text: 'text-rose-700' },
  'Segurança': { icon: Shield, bar: 'bg-zinc-500', text: 'text-zinc-700' },
  'Transporte': { icon: Truck, bar: 'bg-orange-500', text: 'text-orange-700' },
};

const ICONE_PADRAO = { icon: Briefcase, bar: 'bg-slate-500', text: 'text-slate-700' };

const CORES_POSTOS_EXTRA = {
  'Apontador': true,
  'Preparador de Cola': true,
  'Operador de Empilhadeira': true,
  'Limpeza': true,
  'Carrinho Dentro': true,
  'Carrinho Fora': true,
};

const getSetorStyle = (nome) => ICONES_SETOR[nome] || ICONE_PADRAO;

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
  const [lider, setLider] = useState('');
  const [gerente, setGerente] = useState('');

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

  // Carrega/salva Líder e Gerente por setor + data (localStorage)
  useEffect(() => {
    if (setorAtivo) {
      const key = `lider_gerente_${setorAtivo.id}_${dataSelecionada}`;
      const salvo = localStorage.getItem(key);
      if (salvo) {
        try {
          const { lider: l, gerente: g } = JSON.parse(salvo);
          setLider(l || '');
          setGerente(g || '');
        } catch { setLider(''); setGerente(''); }
      } else {
        setLider(''); setGerente('');
      }
    }
  }, [setorAtivo, dataSelecionada]);

  const salvarLiderGerente = (novoLider, novoGerente) => {
    if (!setorAtivo) return;
    const key = `lider_gerente_${setorAtivo.id}_${dataSelecionada}`;
    localStorage.setItem(key, JSON.stringify({ lider: novoLider, gerente: novoGerente }));
  };

  useEffect(() => {
    if (setorId) {
      const encontrado = setores.find(x => x.id === setorId);
      if (encontrado) setSetorAtivo(encontrado);
    }
  }, [setorId, setores]);

  const getContagem = (setorId) => funcionarios.filter(f => f.setor_principal === setorId).length;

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

    const alocacaoAnterior = alocacoes.find(a => a.funcionario_id === funcionarioId && a.data === dataSelecionada);
    if (alocacaoAnterior) {
      await base44.entities.Alocacao.delete(alocacaoAnterior.id);
    }

    const postoDestino = postos.find(p => p.id === destPostoId);
    const novaAlocacao = await base44.entities.Alocacao.create({
      funcionario_id: funcionarioId,
      posto_trabalho_id: destPostoId,
      data: dataSelecionada,
      funcao: postoDestino?.funcao || funcionario.funcao || '',
    });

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

  const renderPostoCard = (postoRaiz) => {
    const filhos = getFilhos(postoRaiz.id);
    return (
      <div key={postoRaiz.id} className="w-72 shrink-0">
        <div className="bg-slate-900 text-white rounded-lg px-3.5 py-2.5 mb-2.5 border border-slate-900">
          <div className="flex items-center gap-2">
            <GripVertical className="w-4 h-4 text-slate-400" />
            <h3 className="font-bold text-sm uppercase tracking-wide">{postoRaiz.nome}</h3>
          </div>
        </div>
        {filhos.map(filho => {
          const netos = getFilhos(filho.id);
          const isSlotLeaf = netos.length === 0 && !!filho.funcao;
          const alocacao = isSlotLeaf ? getAlocacao(filho.id) : null;
          if (isSlotLeaf) {
            return (
              <Droppable key={filho.id} droppableId={filho.id}>
                {(provided, snapshot) => (
                  <div ref={provided.innerRef} {...provided.droppableProps}
                    className={`mb-2 rounded-lg border-2 transition-colors duration-150 ${snapshot.isDraggingOver ? 'border-slate-900 bg-slate-100' : 'border-slate-200 bg-white'} ${alocacao ? 'border-solid' : 'border-dashed'}`}>
                    <div className="px-3 py-1.5 bg-slate-50 rounded-t-lg border-b border-slate-100">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{filho.nome}</p>
                    </div>
                    <div className="p-2.5 min-h-[64px]">
                      {alocacao ? (
                        <div className={`px-3 py-2 rounded-md border-l-[3px] ${STATUS_CORES[alocacao.status] || STATUS_CORES.ativo} relative group shadow-sm border-y border-r border-slate-200`}>
                          <p className="font-bold text-slate-800 text-xs">{alocacao.nome}</p>
                          <p className="text-[11px] text-slate-400">{alocacao.funcao || filho.funcao}</p>
                          <button onClick={() => removerAlocacao(alocacoes.find(a => a.posto_trabalho_id === filho.id)?.id)}
                            className="absolute top-1.5 right-1.5 p-1 rounded-md hover:bg-red-50 text-red-300 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="text-center py-2.5">
                          <p className="text-[11px] text-slate-300 font-medium">Arraste aqui</p>
                        </div>
                      )}
                      {provided.placeholder}
                    </div>
                  </div>
                )}
              </Droppable>
            );
          }
          return (
            <div key={filho.id} className="mb-2.5 bg-white rounded-lg border border-slate-200 overflow-hidden">
              <div className="px-3 py-2 bg-slate-50 border-b border-slate-200">
                <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">{filho.nome}</p>
              </div>
              <div className="p-2 space-y-1.5">
                {netos.map(neto => {
                  const alocNeto = getAlocacao(neto.id);
                  return (
                    <Droppable key={neto.id} droppableId={neto.id}>
                      {(provided, snapshot) => (
                        <div ref={provided.innerRef} {...provided.droppableProps}
                          className={`rounded-lg border-2 transition-colors duration-150 min-h-[56px] ${snapshot.isDraggingOver ? 'border-slate-900 bg-slate-100' : 'border-slate-100 bg-slate-50/50'} ${alocNeto ? 'border-solid' : 'border-dashed'}`}>
                          <div className="px-2.5 pt-1.5">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{neto.nome}</span>
                          </div>
                          <div className="px-2 pb-2">
                            {alocNeto ? (
                              <div className={`px-2.5 py-1.5 rounded-md border-l-[3px] ${STATUS_CORES[alocNeto.status] || STATUS_CORES.ativo} relative group shadow-sm border-y border-r border-slate-200`}>
                                <p className="font-bold text-slate-800 text-xs">{alocNeto.nome}</p>
                                <button onClick={() => removerAlocacao(alocacoes.find(a => a.posto_trabalho_id === neto.id)?.id)}
                                  className="absolute top-0.5 right-0.5 p-0.5 rounded hover:bg-red-50 text-red-300 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <p className="text-[11px] text-slate-300 text-center py-1">—</p>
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
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-[3px] border-slate-300 border-t-slate-900 animate-spin" />
      </div>
    );
  }

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="min-h-screen bg-slate-100">
        {/* Header */}
        <div className="bg-white border-b border-slate-200 sticky top-0 z-30">
          <div className="px-4 py-3 flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <button onClick={() => navigate(createPageUrl('RH'))}
                className="p-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-600 transition-colors">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 leading-none">Recursos Humanos</p>
                <h1 className="text-lg font-bold text-slate-900 leading-tight">Quadro Operacional</h1>
              </div>
              {setorAtivo && (
                <div className="flex items-center gap-2 border-l border-slate-200 pl-3 ml-1">
                  <input type="date" value={dataSelecionada} onChange={e => setDataSelecionada(e.target.value)}
                    className="text-xs border border-slate-300 rounded-lg px-3 py-1.5 bg-white text-slate-600 font-semibold focus:outline-none focus:ring-2 focus:ring-slate-300 transition-all" />
                  <span className="text-xs text-slate-400 hidden sm:inline">
                    {format(new Date(dataSelecionada + 'T12:00:00'), "dd 'de' MMM", { locale: ptBR })}
                  </span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <select value={setorAtivo?.id || ''} onChange={e => {
                const s = setores.find(x => x.id === e.target.value);
                setSetorAtivo(s || null);
              }} className="text-sm border border-slate-300 rounded-lg px-3 py-2.5 bg-white font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-300 transition-all cursor-pointer">
                <option value="">Todos os setores...</option>
                {setores.map(s => (
                  <option key={s.id} value={s.id}>{s.nome}</option>
                ))}
              </select>
              <button onClick={() => navigate(createPageUrl('CadastroFuncionario'))}
                className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-semibold transition-colors border border-slate-900">
                <UserPlus className="w-4 h-4" /> Funcionário
              </button>
            </div>
          </div>
        </div>

        {/* Tela de Seleção de Setor */}
        {!setorAtivo ? (
          <div className="max-w-5xl mx-auto px-4 py-8">
            <div className="flex items-center gap-3 mb-6">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Distribuição de Pessoal</h2>
                <p className="text-sm text-slate-500">Selecione um setor para organizar os postos de trabalho (arraste e solte)</p>
              </div>
              <div className="flex-1 border-t border-slate-200" />
              <Calendar className="w-5 h-5 text-slate-300 shrink-0" />
            </div>

            {/* Grid de Setores */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {setores.map(s => {
                const st = getSetorStyle(s.nome);
                const Icon = st.icon;
                const count = getContagem(s.id);
                return (
                  <button key={s.id}
                    onClick={() => setSetorAtivo(s)}
                    className={`relative group text-left p-4 rounded-lg border border-slate-200 bg-white hover:border-slate-500 transition-colors overflow-hidden`}>
                    <div className={`absolute top-0 left-0 w-full h-1 ${st.bar}`} />
                    <div className="flex items-start justify-between mb-3">
                      <div className={`w-9 h-9 rounded-md ${st.bar} flex items-center justify-center`}>
                        <Icon className="w-4 h-4 text-white" />
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600 group-hover:translate-x-0.5 transition-colors" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 leading-tight">{s.nome}</h3>
                    <div className="flex items-center gap-1.5 mt-1.5">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-xs font-semibold text-slate-500 tabular-nums">{count} funcionário{count !== 1 ? 's' : ''}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* Board do Setor Selecionado */
          <div className="px-4 py-4">
            {/* Banner do Setor */}
            <div className="mb-4 flex items-center gap-4 p-4 bg-white rounded-lg border border-slate-200">
              {(() => {
                const st = getSetorStyle(setorAtivo.nome);
                const Icon = st.icon;
                return (
                  <>
                    <div className={`w-11 h-11 rounded-lg ${st.bar} flex items-center justify-center shrink-0`}>
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-lg font-bold text-slate-900">{setorAtivo.nome}</h2>
                        <button onClick={() => setSetorAtivo(null)}
                          className="px-2.5 py-1 text-xs font-semibold text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors">
                          Trocar setor
                        </button>
                      </div>
                      <div className="flex items-center gap-4 mt-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Líder:</span>
                          <input
                            type="text"
                            value={lider}
                            onChange={e => { setLider(e.target.value); salvarLiderGerente(e.target.value, gerente); }}
                            placeholder="—"
                            className="text-xs font-semibold text-slate-700 border-b border-slate-200 focus:border-slate-900 focus:outline-none bg-transparent px-1 py-0.5 w-28 transition-colors"
                          />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Gerente:</span>
                          <input
                            type="text"
                            value={gerente}
                            onChange={e => { setGerente(e.target.value); salvarLiderGerente(lider, e.target.value); }}
                            placeholder="—"
                            className="text-xs font-semibold text-slate-700 border-b border-slate-200 focus:border-slate-900 focus:outline-none bg-transparent px-1 py-0.5 w-28 transition-colors"
                          />
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {postosRaiz.length} postos · {funcionariosNaoAlocados.length} disponíveis · {alocacoes.length} alocados
                      </p>
                    </div>
                  </>
                );
              })()}
            </div>

            <div className="flex gap-4" style={{ minHeight: '65vh' }}>
              {/* Coluna de Funcionários Não Alocados */}
              <Droppable droppableId="nao-alocados">
                {(provided, snapshot) => (
                  <div ref={provided.innerRef} {...provided.droppableProps}
                    className={`w-64 shrink-0 bg-white rounded-lg border-2 transition-colors ${snapshot.isDraggingOver ? 'border-slate-900 bg-slate-50' : 'border-slate-300 border-dashed'} p-3.5`}>
                    <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-slate-200">
                      <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                        <Users className="w-3.5 h-3.5" /> Disponíveis
                      </h3>
                      <span className="text-xs font-bold text-white bg-slate-900 px-2 py-0.5 rounded-md tabular-nums">
                        {funcionariosNaoAlocados.length}
                      </span>
                    </div>
                    <div className="space-y-2 max-h-[calc(100vh-280px)] overflow-y-auto pr-1">
                      {funcionariosNaoAlocados.map((f, i) => (
                        <Draggable key={f.id} draggableId={`func-${f.id}`} index={i}>
                          {(provided, snapshot) => (
                            <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps}
                              className={`px-3 py-2.5 rounded-md border-l-[3px] border-y border-r border-slate-200 cursor-grab active:cursor-grabbing transition-shadow duration-150
                                ${STATUS_CORES[f.status] || STATUS_CORES.ativo} 
                                ${snapshot.isDragging ? 'shadow-lg ring-1 ring-slate-900/30 z-50' : 'shadow-sm hover:shadow-md'}`}>
                              <p className="font-bold text-slate-800 text-xs leading-tight">{f.nome}</p>
                              <p className="text-[11px] text-slate-500 mt-0.5">{f.funcao || '—'}</p>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                      {funcionariosNaoAlocados.length === 0 && (
                        <div className="text-center py-8">
                          <div className="w-10 h-10 mx-auto mb-2 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center">
                            <Users className="w-5 h-5 text-slate-400" />
                          </div>
                          <p className="text-xs font-semibold text-slate-400">Todos alocados</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </Droppable>

              {/* Quadro de Postos */}
              <div className="flex-1 overflow-x-auto">
                <div className="flex flex-col gap-4" style={{ minWidth: 'max-content' }}>
                  {/* Linha 1: Rolos */}
                  <div className="flex gap-4">
                    {postosRaiz.filter(p => !CORES_POSTOS_EXTRA[p.nome]).map(renderPostoCard)}
                  </div>
                  {/* Linha 2: Postos extras (abaixo dos rolos) */}
                  {postosRaiz.filter(p => CORES_POSTOS_EXTRA[p.nome]).length > 0 && (
                    <div className="flex gap-4 flex-wrap">
                      {postosRaiz.filter(p => CORES_POSTOS_EXTRA[p.nome]).map(renderPostoCard)}
                    </div>
                  )}
                  {postosRaiz.length === 0 && (
                    <div className="text-center py-20 w-full min-w-[400px]">
                      <div className="w-14 h-14 mx-auto mb-4 rounded-lg bg-white border border-slate-200 flex items-center justify-center">
                        <Factory className="w-7 h-7 text-slate-300" />
                      </div>
                      <p className="text-base font-bold text-slate-500 mb-1">Nenhum posto configurado</p>
                      <p className="text-sm text-slate-400">Configure os postos de trabalho para este setor</p>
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