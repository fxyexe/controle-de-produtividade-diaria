import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Lock, CheckCircle, RotateCcw, Trash2, Eye, ChevronDown, Search, Pencil, Check, X, Loader2, AlertTriangle } from 'lucide-react';
import { Input } from "@/components/ui/input";
import AssinaturaModal from '@/components/qualidade-acabamento/AssinaturaModal';
import AssinaturaPadraoBotao from '@/components/qualidade-acabamento/AssinaturaPadraoBotao';

const TIPOS = [
  { key: 'esquadrejadeira', label: 'Esquadrejadeira', codigo: 'RQ-10' },
  { key: 'lixadeira', label: 'Lixadeira', codigo: 'RQ-11' },
  { key: 'produto_acabado', label: 'Produto Acabado', codigo: 'RQ-12' },
  { key: 'formao', label: 'Formão', codigo: 'RQ-09' },
  { key: 'prensa', label: 'Prensa', codigo: 'RQ-08' },
];

export default function ArquivoMortoQualidade({ arquivoMorto = [], isLoading, isAdmin, isEncarregado, onVisualizar }) {
  const queryClient = useQueryClient();
  const usuarioLogado = JSON.parse(localStorage.getItem('usuarioLogado') || '{}');
  const loginUsuarioId = usuarioLogado?.id;
  const [busca, setBusca] = useState('');
  const [turnoFiltro, setTurnoFiltro] = useState('todos');
  const [tiposExpandidos, setTiposExpandidos] = useState({});
  const [executando, setExecutando] = useState(null); // id da folha em operação
  const [editandoResponsavel, setEditandoResponsavel] = useState(null); // id da folha sendo editada
  const [novoResponsavel, setNovoResponsavel] = useState('');
  const [editandoData, setEditandoData] = useState(null); // id da folha editando data
  const [novaData, setNovaData] = useState('');
  const [folhaParaAssinar, setFolhaParaAssinar] = useState(null); // folha finalizada sem assinatura

  const souITDeveloper = usuarioLogado?.tipo === 'admin';
  const { data: configs = [] } = useQuery({
    queryKey: ['config-sistema'],
    queryFn: () => base44.entities.ConfigSistema.list(),
  });
  const temAssinaturaPadrao = !!configs?.[0]?.assinatura_padrao_cadastrada;

  const toggleTipo = (key) =>
    setTiposExpandidos(prev => ({ ...prev, [key]: !prev[key] }));

  const reabrir = async (f) => {
    if (executando || !window.confirm('Reabrir esta folha?')) return;
    setExecutando(f.id);
    try {
      await base44.entities.FolhaQualidadeAcabamento.update(f.id, { status: 'em_andamento' });
      queryClient.invalidateQueries(['qualidade-acabamento-arquivo']);
      queryClient.invalidateQueries(['qualidade-acabamento']);
    } finally {
      setExecutando(null);
    }
  };

  const excluir = async (f) => {
    if (executando || !window.confirm('Excluir permanentemente?')) return;
    setExecutando(f.id);
    try {
      await base44.entities.FolhaQualidadeAcabamento.delete(f.id);
      queryClient.invalidateQueries(['qualidade-acabamento-arquivo']);
    } finally {
      setExecutando(null);
    }
  };

  const alterarTurno = async (f) => {
    const novoTurno = (f.turno || 'dia') === 'dia' ? 'noite' : 'dia';
    // Um clique no selo trocava o turno na hora, sem aviso, deixando a folha
    // com horários do turno anterior. Agora exige confirmação.
    if (!window.confirm(`Alterar o turno desta folha para ${novoTurno === 'noite' ? 'Noite' : 'Dia'}?\n\nOs horários já lançados não são alterados.`)) return;
    await base44.entities.FolhaQualidadeAcabamento.update(f.id, { turno: novoTurno });
    queryClient.invalidateQueries(['qualidade-acabamento-arquivo']);
  };

  const iniciarEdicaoResponsavel = (f) => {
    setEditandoResponsavel(f.id);
    setNovoResponsavel(f.responsavel || '');
  };

  const cancelarEdicao = () => {
    setEditandoResponsavel(null);
    setNovoResponsavel('');
  };

  const salvarResponsavel = async (f) => {
    if (!novoResponsavel.trim()) return;
    setExecutando(f.id);
    try {
      await base44.functions.invoke('salvarEdicaoFolhaAcabamento', {
        folhaId: f.id,
        loginUsuarioId,
        responsavel: novoResponsavel.trim(),
      });
      queryClient.invalidateQueries(['qualidade-acabamento-arquivo']);
      cancelarEdicao();
      toast.success('Responsável atualizado!');
    } catch (e) {
      toast.error('Erro ao alterar responsável: ' + (e?.response?.data?.error || e?.message || String(e)));
    } finally {
      setExecutando(null);
    }
  };

  const iniciarEdicaoData = (f) => {
    setEditandoData(f.id);
    setNovaData(f.data ? f.data.split('T')[0] : '');
  };

  const cancelarEdicaoData = () => {
    setEditandoData(null);
    setNovaData('');
  };

  const salvarData = async (f) => {
    if (!novaData) return;
    setExecutando(f.id);
    try {
      await base44.functions.invoke('salvarEdicaoFolhaAcabamento', {
        folhaId: f.id,
        loginUsuarioId,
        data: novaData,
      });
      queryClient.invalidateQueries(['qualidade-acabamento-arquivo']);
      cancelarEdicaoData();
      toast.success('Data atualizada!');
    } catch (e) {
      toast.error('Erro ao alterar data: ' + (e?.response?.data?.error || e?.message || String(e)));
    } finally {
      setExecutando(null);
    }
  };

  // Reflete a assinatura na lista na hora. Não relê o Arquivo Morto inteiro:
  // esse recarregamento (milhares de folhas) estourava o limite de leitura de
  // dados do aplicativo a cada assinatura.
  const marcarAssinada = (folhaId, assinaturaUrl) => {
    queryClient.setQueryData(['qualidade-acabamento-arquivo'], (anteriores) =>
      Array.isArray(anteriores)
        ? anteriores.map(x => (x.id === folhaId ? { ...x, assinatura_registrada: !!assinaturaUrl } : x))
        : anteriores
    );
    queryClient.invalidateQueries({ queryKey: ['qualidade-acabamento'] });
  };

  // Assina uma folha finalizada que ficou sem assinatura. Erros sobem para o
  // modal de assinatura, que os exibe ao usuário.
  const assinarFolha = async (assinaturaDataUrl) => {
    const f = folhaParaAssinar;
    if (!f) throw new Error('Nenhuma folha selecionada.');
    setExecutando(f.id);
    try {
      const res = await base44.functions.invoke('salvarEdicaoFolhaAcabamento', {
        folhaId: f.id,
        loginUsuarioId,
        assinaturaDataUrl,
      });
      const salva = res?.data?.folha?.assinatura_url;
      if (!res?.data?.success || !salva) throw new Error(res?.data?.error || 'A assinatura não foi salva.');
      marcarAssinada(f.id, salva);
      toast.success('Folha assinada!');
    } finally {
      setExecutando(null);
    }
  };

  // Aplica a assinatura padrão (exclusiva do IT Developer).
  const assinarComPadrao = async () => {
    const f = folhaParaAssinar;
    if (!f) throw new Error('Nenhuma folha selecionada.');
    setExecutando(f.id);
    try {
      const res = await base44.functions.invoke('assinaturaPadraoAcabamento', {
        acao: 'aplicar',
        folhaId: f.id,
        loginUsuarioId,
      });
      const salva = res?.data?.folha?.assinatura_url;
      if (!res?.data?.success || !salva) throw new Error(res?.data?.error || 'A assinatura não foi salva.');
      marcarAssinada(f.id, salva);
      toast.success('Folha assinada com a assinatura padrão!');
    } finally {
      setExecutando(null);
    }
  };

  const filtrar = (folhas) => {
    return folhas.filter(f => {
      const dataStr = f.data ? format(new Date(f.data + 'T12:00'), 'dd/MM/yyyy') : '';
      const matchBusca = !busca || dataStr.includes(busca) || (f.responsavel || '').toLowerCase().includes(busca.toLowerCase());
      const matchTurno = turnoFiltro === 'todos' || (f.turno || 'dia') === turnoFiltro;
      return matchBusca && matchTurno;
    });
  };

  const totalGeral = arquivoMorto.length;

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="w-14 h-14 bg-blue-50 rounded-xl flex items-center justify-center mb-4">
          <Loader2 className="w-7 h-7 text-blue-600 animate-spin" />
        </div>
        <p className="text-sm font-semibold text-slate-600 mb-1">Carregando arquivo morto...</p>
        <p className="text-xs text-slate-400">Buscando as folhas finalizadas, aguarde alguns segundos.</p>
      </div>
    );
  }

  return (
    <div>
      {/* Cabeçalho */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-bold text-slate-700 flex items-center gap-2">
          <Lock className="w-4 h-4 text-amber-600" />
          Arquivo Morto
          <span className="text-xs font-normal text-slate-400">({totalGeral} folha{totalGeral !== 1 ? 's' : ''})</span>
        </h2>
        {souITDeveloper && <AssinaturaPadraoBotao loginUsuarioId={loginUsuarioId} />}
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="relative flex-1 min-w-40 max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <Input
            value={busca}
            onChange={e => setBusca(e.target.value)}
            placeholder="Buscar por data ou responsável..."
            className="pl-8 h-8 text-xs"
          />
        </div>
        <div className="flex rounded-lg overflow-hidden border border-slate-300 h-8 text-xs">
          {[
            { v: 'todos', label: 'Todos' },
            { v: 'dia', label: '☀️ Dia' },
            { v: 'noite', label: '🌙 Noite' },
          ].map(({ v, label }) => (
            <button key={v} onClick={() => setTurnoFiltro(v)}
              className={`px-3 font-semibold transition-all ${turnoFiltro === v ? 'bg-slate-800 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Lista por tipo */}
      {arquivoMorto.length === 0 ? (
        <div className="text-center py-16 text-slate-400 text-sm">Nenhuma folha finalizada ainda.</div>
      ) : (
        <div className="space-y-2">
          {TIPOS.map(tipo => {
            const folhasDoTipo = filtrar(
              arquivoMorto.filter(f => f.tipo === tipo.key).sort((a, b) => new Date(b.data) - new Date(a.data))
            );
            if (folhasDoTipo.length === 0) return null;
            const expandido = tiposExpandidos[tipo.key];

            return (
              <div key={tipo.key} className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                {/* Header do tipo */}
                <button
                  onClick={() => toggleTipo(tipo.key)}
                  className="w-full flex items-center justify-between px-4 py-3 bg-slate-50 hover:bg-slate-100 transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <span className="px-2 py-0.5 bg-slate-800 text-white text-xs font-bold rounded-md">{tipo.codigo}</span>
                    <span className="text-sm font-bold text-slate-700">{tipo.label}</span>
                    <span className="text-xs text-slate-400 bg-slate-200 rounded-full px-2 py-0.5">
                      {folhasDoTipo.length} folha{folhasDoTipo.length !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${expandido ? 'rotate-180' : ''}`} />
                </button>

                {/* Folhas */}
                {expandido && (
                  <div className="divide-y divide-slate-100">
                    {folhasDoTipo.map(f => {
                      const turno = f.turno || 'dia';
                      const semAssinatura = !f.assinatura_registrada;
                      return (
                        <div key={f.id} className={`flex items-center justify-between px-4 py-2.5 transition-colors ${semAssinatura ? 'bg-red-50 hover:bg-red-100' : 'bg-white hover:bg-slate-50'}`}>
                          <div className="flex items-center gap-3">
                            {semAssinatura
                              ? <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                              : <CheckCircle className="w-3.5 h-3.5 text-green-500 shrink-0" />}
                            <div className="flex items-center">
                              {editandoData === f.id ? (
                                <span className="flex items-center gap-1">
                                  <input
                                    type="date"
                                    value={novaData}
                                    onChange={e => setNovaData(e.target.value)}
                                    onKeyDown={e => { if (e.key === 'Enter') salvarData(f); if (e.key === 'Escape') cancelarEdicaoData(); }}
                                    className="text-xs border border-slate-300 rounded px-1.5 py-0.5 focus:outline-none focus:border-blue-400"
                                    autoFocus
                                    disabled={!!executando}
                                  />
                                  <button onClick={() => salvarData(f)} disabled={!!executando || !novaData} className="text-green-600 hover:text-green-700">
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <button onClick={cancelarEdicaoData} className="text-slate-400 hover:text-slate-600">
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </span>
                              ) : (
                                <span className="text-sm font-medium text-slate-800 inline-flex items-center gap-1">
                                  {f.data ? format(new Date(f.data + 'T12:00'), "dd/MM/yyyy", { locale: ptBR }) : '—'}
                                  {(isAdmin || isEncarregado) && (
                                    <button onClick={() => iniciarEdicaoData(f)} className="text-slate-300 hover:text-blue-500 transition-colors">
                                      <Pencil className="w-3 h-3" />
                                    </button>
                                  )}
                                </span>
                              )}
                            </div>
                              {editandoResponsavel === f.id ? (
                                <span className="ml-2 flex items-center gap-1">
                                  <input
                                    value={novoResponsavel}
                                    onChange={e => setNovoResponsavel(e.target.value)}
                                    onKeyDown={e => { if (e.key === 'Enter') salvarResponsavel(f); if (e.key === 'Escape') cancelarEdicao(); }}
                                    className="text-xs border border-slate-300 rounded px-2 py-0.5 w-32 focus:outline-none focus:border-blue-400"
                                    autoFocus
                                    disabled={!!executando}
                                  />
                                  <button onClick={() => salvarResponsavel(f)} disabled={!!executando || !novoResponsavel.trim()} className="text-green-600 hover:text-green-700">
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <button onClick={cancelarEdicao} className="text-slate-400 hover:text-slate-600">
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </span>
                              ) : (
                                <span className="ml-2 text-xs text-slate-400 inline-flex items-center gap-1">
                                  {f.responsavel ? (
                                    <>
                                      · {f.responsavel}
                                      {(isAdmin || isEncarregado) && (
                                        <button onClick={() => iniciarEdicaoResponsavel(f)} className="text-slate-300 hover:text-blue-500 transition-colors ml-0.5">
                                          <Pencil className="w-3 h-3" />
                                        </button>
                                      )}
                                    </>
                                  ) : (
                                    (isAdmin || isEncarregado) ? (
                                      <button onClick={() => iniciarEdicaoResponsavel(f)} className="text-amber-500 hover:text-amber-600 font-medium underline">
                                        + adicionar responsável
                                      </button>
                                    ) : (
                                      <span className="text-slate-300 italic">· sem responsável</span>
                                    )
                                  )}
                                </span>
                              )}
                            <button
                              onClick={() => isAdmin && alterarTurno(f)}
                              title={isAdmin ? 'Clique para alternar turno' : ''}
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full transition-opacity ${turno === 'noite' ? 'bg-slate-700 text-white' : 'bg-amber-400 text-amber-900'} ${isAdmin ? 'cursor-pointer hover:opacity-75' : 'cursor-default'}`}>
                              {turno === 'noite' ? '🌙' : '☀️'} {turno === 'noite' ? 'Noite' : 'Dia'}
                            </button>
                            {semAssinatura && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-600 text-white">
                                ⚠ Falta assinatura
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            {semAssinatura && (
                              <button onClick={() => setFolhaParaAssinar(f)} disabled={!!executando}
                                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors disabled:opacity-50">
                                <Pencil className="w-3 h-3" /> Assinar
                              </button>
                            )}
                            <button onClick={() => onVisualizar(f)}
                              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 text-xs font-medium hover:bg-blue-100 transition-colors">
                              <Eye className="w-3 h-3" /> Ver
                            </button>
                            {isAdmin && (
                              <>
                                <button onClick={() => reabrir(f)} disabled={!!executando}
                                 className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-xs font-medium hover:bg-amber-100 transition-colors disabled:opacity-50">
                                 <RotateCcw className="w-3 h-3" /> Reabrir
                                </button>
                                <button onClick={() => excluir(f)} disabled={!!executando}
                                 className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium hover:bg-red-100 transition-colors disabled:opacity-50">
                                 <Trash2 className="w-3 h-3" /> Excluir
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {folhaParaAssinar && (
        <AssinaturaModal
          onConfirmar={assinarFolha}
          onUsarPadrao={souITDeveloper && temAssinaturaPadrao ? assinarComPadrao : undefined}
          textoCarregando="Salvando assinatura da folha..."
          textoSucesso="Folha assinada!"
          onCancelar={() => setFolhaParaAssinar(null)}
          onConcluido={() => setFolhaParaAssinar(null)}
        />
      )}
    </div>
  );
}