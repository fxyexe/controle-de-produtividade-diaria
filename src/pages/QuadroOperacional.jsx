import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { 
  ArrowLeft, Plus, Trash2, Users, GripVertical, 
  Calendar, Search, ChevronRight, Factory, Wind, 
  Cog, Truck, Shield, ClipboardCheck, Flame, 
  Warehouse, Brush, Wrench, Monitor, DoorOpen,
  Briefcase, Sun, Moon, LayoutGrid, UserPlus, Layers
} from 'lucide-react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

const STATUS_CORES = {
  ativo: 'border-l-emerald-500 bg-white',
  ferias: 'border-l-amber-500 bg-amber-50/50',
  atestado: 'border-l-orange-500 bg-orange-50/50',
  afastado: 'border-l-red-500 bg-red-50/50',
  treinamento: 'border-l-blue-500 bg-blue-50/50',
  desligado: 'border-l-gray-400 bg-gray-100 opacity-60',
};

const ICONES_SETOR = {
  'Colagem Dia': { icon: Layers, color: 'from-amber-400 to-orange-500', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', bar: 'bg-amber-500' },
  'Colagem Noite': { icon: Layers, color: 'from-amber-600 to-orange-700', bg: 'bg-amber-100/50', text: 'text-amber-800', border: 'border-amber-300', bar: 'bg-amber-600' },
  'Acabamento Dia': { icon: Brush, color: 'from-emerald-400 to-teal-500', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', bar: 'bg-emerald-500' },
  'Acabamento Noite': { icon: Brush, color: 'from-emerald-600 to-teal-700', bg: 'bg-emerald-100/50', text: 'text-emerald-800', border: 'border-emerald-300', bar: 'bg-emerald-600' },
  'Laminadora Dia': { icon: Factory, color: 'from-blue-400 to-cyan-500', bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', bar: 'bg-blue-500' },
  'Laminadora Noite': { icon: Factory, color: 'from-blue-600 to-cyan-700', bg: 'bg-blue-100/50', text: 'text-blue-800', border: 'border-blue-300', bar: 'bg-blue-600' },
  'Secador': { icon: Wind, color: 'from-sky-400 to-blue-500', bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200', bar: 'bg-sky-500' },
  'Almoxarifado': { icon: Warehouse, color: 'from-violet-400 to-purple-500', bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200', bar: 'bg-violet-500' },
  'Caldeira': { icon: Flame, color: 'from-red-400 to-rose-500', bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', bar: 'bg-red-500' },
  'Expedição': { icon: Truck, color: 'from-teal-400 to-green-500', bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200', bar: 'bg-teal-500' },
  'Limpeza': { icon: Brush, color: 'from-cyan-400 to-sky-500', bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200', bar: 'bg-cyan-500' },
  'Manutenção': { icon: Wrench, color: 'from-slate-500 to-zinc-600', bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200', bar: 'bg-slate-500' },
  'PCP': { icon: Monitor, color: 'from-indigo-400 to-purple-500', bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200', bar: 'bg-indigo-500' },
  'Portaria': { icon: DoorOpen, color: 'from-stone-400 to-neutral-500', bg: 'bg-stone-50', text: 'text-stone-700', border: 'border-stone-200', bar: 'bg-stone-500' },
  'Qualidade': { icon: ClipboardCheck, color: 'from-rose-400 to-pink-500', bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', bar: 'bg-rose-500' },
  'Segurança': { icon: Shield, color: 'from-zinc-500 to-slate-600', bg: 'bg-zinc-50', text: 'text-zinc-700', border: 'border-zinc-200', bar: 'bg-zinc-500' },
  'Transporte': { icon: Truck, color: 'from-orange-400 to-amber-500', bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', bar: 'bg-orange-500' },
};

const ICONE_PADRAO = { icon: Briefcase, color: 'from-slate-400 to-gray-500', bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200', bar: 'bg-slate-500' };

const CORES_POSTOS_EXTRA = {
  'Apontador': 'from-indigo-500 to-violet-600',
  'Preparador de Cola': 'from-teal-500 to-cyan-600',
  'Operador de Empilhadeira': 'from-amber-500 to-yellow-600',
  'Limpeza': 'from-rose-500 to-pink-600',
  'Carrinho Dentro': 'from-emerald-500 to-green-600',
  'Carrinho Fora': 'from-emerald-500 to-green-600',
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

  const renderPostoCard = (postoRaiz, idx) => {
    const filhos = getFilhos(postoRaiz.id);
    const st = getSetorStyle(setorAtivo?.nome || '');
    const postoColor = CORES_POSTOS_EXTRA[postoRaiz.nome] || st.color;
    return (
      <motion.div key={postoRaiz.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }}
        className="w-72 shrink-0">
        <div className={`bg-gradient-to-br ${postoColor} text-white rounded-2xl px-4 py-3.5 mb-3 shadow-lg`}>
          <div className="flex items-center gap-2.5">
            <GripVertical className="w-4 h-4 text-white/60" />
            <h3 className="font-extrabold text-sm">{postoRaiz.nome}</h3>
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
                    className={`mb-2 rounded-xl border-2 transition-all duration-200 ${snapshot.isDraggingOver ? 'border-indigo-400 bg-indigo-50/70 shadow-inner scale-[1.02]' : 'border-slate-200 bg-white'} ${alocacao ? 'border-solid shadow-sm' : 'border-dashed'}`}>
                    <div className="px-3 py-2 bg-slate-50/70 rounded-t-xl border-b border-slate-100">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">{filho.nome}</p>
                    </div>
                    <div className="p-2.5 min-h-[64px]">
                      {alocacao ? (
                        <div className={`px-3 py-2 rounded-xl border-l-[3px] ${STATUS_CORES[alocacao.status] || STATUS_CORES.ativo} relative group bg-white shadow-sm`}>
                          <p className="font-bold text-slate-800 text-xs">{alocacao.nome}</p>
                          <p className="text-[11px] text-slate-400">{alocacao.funcao || filho.funcao}</p>
                          <button onClick={() => removerAlocacao(alocacoes.find(a => a.posto_trabalho_id === filho.id)?.id)}
                            className="absolute top-1.5 right-1.5 p-1 rounded-lg hover:bg-red-50 text-red-300 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-all">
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
            <div key={filho.id} className="mb-3 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-3 py-2.5 bg-gradient-to-r from-indigo-50 to-purple-50 border-b border-indigo-100">
                <p className="text-xs font-extrabold text-indigo-700">{filho.nome}</p>
              </div>
              <div className="p-2 space-y-1.5">
                {netos.map(neto => {
                  const alocNeto = getAlocacao(neto.id);
                  return (
                    <Droppable key={neto.id} droppableId={neto.id}>
                      {(provided, snapshot) => (
                        <div ref={provided.innerRef} {...provided.droppableProps}
                          className={`rounded-xl border-2 transition-all duration-200 min-h-[56px] ${snapshot.isDraggingOver ? 'border-indigo-400 bg-indigo-50/50 scale-[1.02]' : 'border-slate-100 bg-slate-50/50'} ${alocNeto ? 'border-solid' : 'border-dashed'}`}>
                          <div className="px-2.5 pt-1.5">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{neto.nome}</span>
                          </div>
                          <div className="px-2 pb-2">
                            {alocNeto ? (
                              <div className={`px-2.5 py-1.5 rounded-lg border-l-[3px] ${STATUS_CORES[alocNeto.status] || STATUS_CORES.ativo} relative group bg-white shadow-sm`}>
                                <p className="font-bold text-slate-800 text-xs">{alocNeto.nome}</p>
                                <button onClick={() => removerAlocacao(alocacoes.find(a => a.posto_trabalho_id === neto.id)?.id)}
                                  className="absolute top-0.5 right-0.5 p-0.5 rounded hover:bg-red-50 text-red-300 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-all">
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <p className="text-[11px] text-slate-200 text-center py-1">—</p>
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
      </motion.div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50 flex items-center justify-center">
        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
          className="w-10 h-10 rounded-full border-[3px] border-indigo-200 border-t-indigo-600" />
      </div>
    );
  }

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50">
        {/* Header */}
        <div className="bg-white/80 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-30 shadow-sm">
          <div className="px-4 py-3 flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <button onClick={() => navigate(createPageUrl('RH'))} className="p-2 rounded-xl hover:bg-slate-100 transition-colors">
                <ArrowLeft className="w-5 h-5 text-slate-500" />
              </button>
              <div>
                <h1 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <LayoutGrid className="w-5 h-5 text-indigo-500" />
                  Quadro Operacional
                </h1>
                {setorAtivo && (
                  <div className="flex items-center gap-2 mt-0.5">
                    <input type="date" value={dataSelecionada} onChange={e => setDataSelecionada(e.target.value)}
                      className="text-xs border border-slate-200 rounded-lg px-3 py-1.5 bg-white text-slate-600 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-200 transition-all" />
                    <span className="text-xs text-slate-400">
                      {format(new Date(dataSelecionada + 'T12:00:00'), "dd 'de' MMM", { locale: ptBR })}
                    </span>
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <select value={setorAtivo?.id || ''} onChange={e => {
                const s = setores.find(x => x.id === e.target.value);
                setSetorAtivo(s || null);
              }} className="text-sm border border-slate-200 rounded-xl px-4 py-2.5 bg-white font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-200 transition-all cursor-pointer">
                <option value="">Todos os setores...</option>
                {setores.map(s => (
                  <option key={s.id} value={s.id}>{s.nome}</option>
                ))}
              </select>
              <button onClick={() => navigate(createPageUrl('CadastroFuncionario'))}
                className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-xl text-sm font-semibold transition-all shadow-md shadow-indigo-200">
                <UserPlus className="w-4 h-4" /> Funcionário
              </button>
            </div>
          </div>
        </div>

        {/* Tela de Seleção de Setor */}
        {!setorAtivo ? (
          <div className="max-w-5xl mx-auto px-4 py-10">
            {/* Hero */}
            <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-xl shadow-indigo-200 mb-5">
                <LayoutGrid className="w-10 h-10 text-white" />
              </div>
              <h2 className="text-3xl font-extrabold text-slate-800 mb-2 tracking-tight">Quadro Operacional</h2>
              <p className="text-slate-500 text-base max-w-md mx-auto">
                Selecione um setor para visualizar e organizar a distribuição dos funcionários com <span className="font-semibold text-indigo-600">drag & drop</span>
              </p>
            </motion.div>

            {/* Grid de Setores */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {setores.map((s, i) => {
                const st = getSetorStyle(s.nome);
                const Icon = st.icon;
                const count = getContagem(s.id);
                return (
                  <motion.button key={s.id}
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04, type: 'spring', stiffness: 200 }}
                    whileHover={{ scale: 1.03, y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSetorAtivo(s)}
                    className={`relative group text-left p-5 rounded-2xl border-2 ${st.border} ${st.bg} hover:shadow-lg transition-all duration-200 overflow-hidden`}
                  >
                    <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${st.color}`} />
                    <div className="flex items-start justify-between mb-3">
                      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${st.color} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}>
                        <Icon className="w-5 h-5 text-white" />
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-400 group-hover:translate-x-1 transition-all" />
                    </div>
                    <h3 className={`text-sm font-bold ${st.text} leading-tight`}>{s.nome}</h3>
                    <div className="flex items-center gap-1.5 mt-1.5">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-xs font-semibold text-slate-500">{count} funcionário{count !== 1 ? 's' : ''}</span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>
        ) : (
          /* Board do Setor Selecionado */
          <div className="px-4 py-4">
            {/* Banner do Setor */}
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
              className="mb-4 flex items-center gap-4 p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
              {(() => {
                const st = getSetorStyle(setorAtivo.nome);
                const Icon = st.icon;
                return (
                  <>
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${st.color} flex items-center justify-center shadow-lg`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <h2 className="text-lg font-extrabold text-slate-800">{setorAtivo.nome}</h2>
                      <div className="flex items-center gap-4 mt-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Líder:</span>
                          <input
                            type="text"
                            value={lider}
                            onChange={e => { setLider(e.target.value); salvarLiderGerente(e.target.value, gerente); }}
                            placeholder="—"
                            className="text-xs font-semibold text-slate-700 border-b border-slate-200 focus:border-indigo-400 focus:outline-none bg-transparent px-1 py-0.5 w-28 transition-colors"
                          />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Gerente:</span>
                          <input
                            type="text"
                            value={gerente}
                            onChange={e => { setGerente(e.target.value); salvarLiderGerente(lider, e.target.value); }}
                            placeholder="—"
                            className="text-xs font-semibold text-slate-700 border-b border-slate-200 focus:border-indigo-400 focus:outline-none bg-transparent px-1 py-0.5 w-28 transition-colors"
                          />
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {postosRaiz.length} postos · {funcionariosNaoAlocados.length} disponíveis · {alocacoes.length} alocados
                      </p>
                    </div>
                    <button onClick={() => setSetorAtivo(null)}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors">
                      Trocar setor
                    </button>
                  </>
                );
              })()}
            </motion.div>

            <div className="flex gap-4" style={{ minHeight: '65vh' }}>
              {/* Coluna de Funcionários Não Alocados */}
              <Droppable droppableId="nao-alocados">
                {(provided, snapshot) => (
                  <motion.div ref={provided.innerRef} {...provided.droppableProps}
                    initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                    className={`w-64 shrink-0 bg-white rounded-2xl border-2 transition-all ${snapshot.isDraggingOver ? 'border-indigo-400 bg-indigo-50/50 shadow-lg' : 'border-dashed border-slate-300'} p-4`}>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                        <Users className="w-3.5 h-3.5" /> Disponíveis
                      </h3>
                      <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                        {funcionariosNaoAlocados.length}
                      </span>
                    </div>
                    <div className="space-y-2 max-h-[calc(100vh-280px)] overflow-y-auto pr-1">
                      {funcionariosNaoAlocados.map((f, i) => (
                        <Draggable key={f.id} draggableId={`func-${f.id}`} index={i}>
                          {(provided, snapshot) => (
                            <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps}
                              className={`px-3 py-2.5 rounded-xl border-l-[3px] cursor-grab active:cursor-grabbing transition-all duration-200
                                ${STATUS_CORES[f.status] || STATUS_CORES.ativo} 
                                ${snapshot.isDragging ? 'shadow-xl scale-105 rotate-1 z-50' : 'shadow-sm hover:shadow-md'}`}>
                              <p className="font-bold text-slate-800 text-xs leading-tight">{f.nome}</p>
                              <p className="text-[11px] text-slate-500 mt-0.5">{f.funcao || '—'}</p>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                      {funcionariosNaoAlocados.length === 0 && (
                        <div className="text-center py-8">
                          <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-emerald-100 flex items-center justify-center">
                            <Users className="w-5 h-5 text-emerald-500" />
                          </div>
                          <p className="text-xs font-semibold text-slate-400">Todos alocados</p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </Droppable>

              {/* Quadro de Postos */}
              <div className="flex-1 overflow-x-auto custom-scrollbar">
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
                      <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-100 flex items-center justify-center">
                        <Factory className="w-8 h-8 text-slate-300" />
                      </div>
                      <p className="text-base font-bold text-slate-400 mb-1">Nenhum posto configurado</p>
                      <p className="text-sm text-slate-300">Configure os postos de trabalho para este setor</p>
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