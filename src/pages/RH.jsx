import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Users, UserCheck, UserX, Calendar, Briefcase, Clock, Search, UserPlus, Activity, LayoutGrid, History, FileText, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Input } from '@/components/ui/input';

const STATUS_CORES = {
  ativo: { text: 'text-emerald-700', dot: 'bg-emerald-500', label: 'Ativo' },
  ferias: { text: 'text-amber-700', dot: 'bg-amber-500', label: 'Férias' },
  atestado: { text: 'text-orange-700', dot: 'bg-orange-500', label: 'Atestado' },
  afastado: { text: 'text-red-700', dot: 'bg-red-500', label: 'Afastado' },
  treinamento: { text: 'text-blue-700', dot: 'bg-blue-500', label: 'Treinamento' },
  desligado: { text: 'text-gray-500', dot: 'bg-gray-400', label: 'Desligado' },
};

const TituloSecao = ({ children }) => (
  <div className="flex items-center gap-3 mb-4">
    <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500">{children}</h2>
    <div className="flex-1 border-t border-slate-200" />
  </div>
);

export default function RH() {
  const navigate = useNavigate();
  const [setores, setSetores] = useState([]);
  const [funcionarios, setFuncionarios] = useState([]);
  const [historico, setHistorico] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState('');
  const [showBusca, setShowBusca] = useState(false);

  const carregar = async () => {
    setLoading(true);
    try {
      const [s, f, h] = await Promise.all([
        base44.entities.Setor.list('ordem', 50),
        base44.entities.Funcionario.list('-created_date', 1000),
        base44.entities.HistoricoMovimentacao.list('-created_date', 20),
      ]);
      setSetores(s.filter(x => x.ativo));
      setFuncionarios(f);
      setHistorico(h);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { carregar(); }, []);

  const stats = {
    total: funcionarios.length,
    ativos: funcionarios.filter(f => f.status === 'ativo').length,
    ferias: funcionarios.filter(f => f.status === 'ferias').length,
    afastados: funcionarios.filter(f => ['afastado', 'atestado'].includes(f.status)).length,
  };

  const funcionariosFiltrados = busca.trim()
    ? funcionarios.filter(f =>
        f.nome?.toLowerCase().includes(busca.toLowerCase()) ||
        f.matricula?.toLowerCase().includes(busca.toLowerCase()) ||
        f.funcao?.toLowerCase().includes(busca.toLowerCase())
      )
    : [];

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-slate-900 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 leading-none">Recursos Humanos</p>
              <h1 className="text-lg font-bold text-slate-900 leading-tight">Gestão de Funcionários</h1>
            </div>
            <span className="hidden sm:inline text-xs text-slate-400 border-l border-slate-200 pl-3 ml-1">
              {format(new Date(), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <button
                onClick={() => { setShowBusca(!showBusca); setBusca(''); }}
                className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg text-sm font-semibold text-slate-700 transition-colors"
              >
                <Search className="w-4 h-4" /> Buscar
              </button>
              {showBusca && (
                <div className="absolute right-0 top-full mt-2 bg-white border border-slate-300 rounded-lg shadow-xl p-3 z-50 w-80">
                  <Input
                    autoFocus
                    value={busca}
                    onChange={e => setBusca(e.target.value)}
                    placeholder="Nome, matrícula ou função..."
                    className="text-sm"
                  />
                  {busca && funcionariosFiltrados.length > 0 && (
                    <div className="mt-2 max-h-60 overflow-y-auto border-t border-slate-100">
                      {funcionariosFiltrados.slice(0, 15).map(f => {
                        const st = STATUS_CORES[f.status] || STATUS_CORES.ativo;
                        return (
                          <div key={f.id} className="flex items-center justify-between px-2 py-2.5 hover:bg-slate-50 cursor-pointer border-b border-slate-50 last:border-b-0"
                            onClick={() => navigate(createPageUrl('CadastroFuncionario') + '?id=' + f.id)}>
                            <div>
                              <p className="text-sm font-semibold text-slate-800">{f.nome}</p>
                              <p className="text-xs text-slate-500">{f.funcao || '—'} · {f.matricula || '—'}</p>
                            </div>
                            <span className={`flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-md bg-slate-100 font-semibold ${st.text}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                              {st.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {busca && funcionariosFiltrados.length === 0 && (
                    <p className="text-xs text-slate-400 mt-2 text-center py-3">Nenhum funcionário encontrado</p>
                  )}
                </div>
              )}
            </div>
            <button onClick={() => navigate(createPageUrl('CadastroFuncionario'))}
              className="flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-sm font-semibold transition-colors border border-slate-900">
              <UserPlus className="w-4 h-4" /> Novo Funcionário
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-4 border-slate-300 border-t-slate-900 rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {/* Painel de Estatísticas */}
            <div className="bg-white rounded-lg border border-slate-200 mb-6">
              <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                {[
                  { icon: <Users className="w-4 h-4" />, label: 'Total', value: stats.total, accent: 'border-t-slate-900' },
                  { icon: <UserCheck className="w-4 h-4" />, label: 'Ativos', value: stats.ativos, accent: 'border-t-emerald-500' },
                  { icon: <Calendar className="w-4 h-4" />, label: 'Férias', value: stats.ferias, accent: 'border-t-amber-500' },
                  { icon: <UserX className="w-4 h-4" />, label: 'Afastados', value: stats.afastados, accent: 'border-t-red-500' },
                ].map((card, i) => (
                  <div key={i} className={`p-4 border-t-4 ${card.accent}`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{card.label}</span>
                      <span className="text-slate-400">{card.icon}</span>
                    </div>
                    <p className="text-3xl font-bold text-slate-900 tabular-nums">{card.value}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Status dos funcionários */}
            <div className="bg-white rounded-lg border border-slate-200 p-5 mb-6">
              <TituloSecao>Status dos Funcionários</TituloSecao>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {Object.entries(STATUS_CORES).map(([key, st]) => {
                  const count = funcionarios.filter(f => f.status === key).length;
                  return (
                    <div key={key} className="flex items-center justify-between px-3 py-2.5 rounded-md border border-slate-200 bg-white">
                      <span className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                        <span className="text-sm font-semibold text-slate-700">{st.label}</span>
                      </span>
                      <span className="text-sm font-bold text-slate-900 tabular-nums">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Setores */}
            <div className="mb-6">
              <TituloSecao>Setores</TituloSecao>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
                {setores.map(setor => {
                  const count = funcionarios.filter(f => f.setor_principal === setor.id).length;
                  return (
                    <button key={setor.id}
                      onClick={() => navigate(createPageUrl('QuadroOperacional') + '?setor=' + setor.id)}
                      className="bg-white border border-slate-200 rounded-lg p-4 text-left hover:border-slate-500 transition-colors group">
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-9 h-9 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center">
                          <Briefcase className="w-4 h-4 text-slate-600" />
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600 transition-colors" />
                      </div>
                      <p className="text-sm font-bold text-slate-900 leading-tight">{setor.nome}</p>
                      <p className="text-xs text-slate-500 mt-1 tabular-nums">{count} funcionário{count !== 1 ? 's' : ''}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              {/* Últimas Movimentações */}
              <div className="bg-white rounded-lg border border-slate-200 p-5">
                <TituloSecao>Últimas Movimentações</TituloSecao>
                {historico.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-6">Nenhuma movimentação registrada</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {historico.slice(0, 10).map((h, i) => (
                      <div key={h.id || i} className="flex items-center gap-3 py-2.5 text-sm border-l-2 border-slate-900 pl-3">
                        <span className="font-semibold text-slate-800 shrink-0">{h.nome_funcionario}</span>
                        <span className="text-slate-400 shrink-0">→</span>
                        <span className="text-slate-700 font-medium truncate">{h.setor_destino || h.posto_destino}</span>
                        <span className="text-xs text-slate-400 ml-auto shrink-0 tabular-nums flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {h.data ? format(new Date(h.data + 'T12:00:00'), 'dd/MM') : ''} {h.hora || ''}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Ações */}
              <div className="bg-white rounded-lg border border-slate-200 p-5">
                <TituloSecao>Ações</TituloSecao>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    { icon: <LayoutGrid className="w-4 h-4" />, label: 'Quadro Operacional', rota: 'QuadroOperacional' },
                    { icon: <UserPlus className="w-4 h-4" />, label: 'Cadastrar Funcionário', rota: 'CadastroFuncionario' },
                    { icon: <History className="w-4 h-4" />, label: 'Histórico Completo', rota: 'QuadroOperacional' },
                    { icon: <FileText className="w-4 h-4" />, label: 'Relatórios', rota: 'QuadroOperacional' },
                  ].map((acao, i) => (
                    <button key={i} onClick={() => navigate(createPageUrl(acao.rota))}
                      className="flex items-center gap-3 px-3 py-2.5 bg-white border border-slate-200 rounded-lg hover:border-slate-500 hover:bg-slate-50 transition-colors text-sm font-semibold text-slate-700 text-left">
                      <span className="w-8 h-8 rounded-md bg-slate-900 flex items-center justify-center shrink-0">
                        <span className="text-white">{acao.icon}</span>
                      </span>
                      {acao.label}
                    </button>
                  ))}
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-400">
                  <Activity className="w-3.5 h-3.5" />
                  Distribuição de pessoal e histórico de movimentações por setor
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}