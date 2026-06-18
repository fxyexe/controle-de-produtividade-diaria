import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Users, UserCheck, UserX, Calendar, Briefcase, Clock, ArrowRight, Search, Plus, Activity, LayoutGrid, UserPlus, History, FileText } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Input } from '@/components/ui/input';
import { motion } from 'framer-motion';

const STATUS_CORES = {
  ativo: { bg: 'bg-emerald-100', text: 'text-emerald-700', border: 'border-emerald-300', label: 'Ativo', cor: '#10b981' },
  ferias: { bg: 'bg-amber-100', text: 'text-amber-700', border: 'border-amber-300', label: 'Férias', cor: '#f59e0b' },
  atestado: { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-300', label: 'Atestado', cor: '#f97316' },
  afastado: { bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-300', label: 'Afastado', cor: '#ef4444' },
  treinamento: { bg: 'bg-blue-100', text: 'text-blue-700', border: 'border-blue-300', label: 'Treinamento', cor: '#3b82f6' },
  desligado: { bg: 'bg-gray-100', text: 'text-gray-500', border: 'border-gray-300', label: 'Desligado', cor: '#6b7280' },
};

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

  const hoje = format(new Date(), 'yyyy-MM-dd');

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header */}
      <div className="bg-white border-b shadow-sm sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-xl flex items-center justify-center">
              <Users className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800">RH — Gestão de Funcionários</h1>
              <p className="text-xs text-slate-500">{format(new Date(), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <button
                onClick={() => { setShowBusca(!showBusca); setBusca(''); }}
                className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-sm font-medium text-slate-700 transition-all"
              >
                <Search className="w-4 h-4" /> Buscar
              </button>
              {showBusca && (
                <div className="absolute right-0 top-full mt-2 bg-white border border-slate-200 rounded-xl shadow-2xl p-3 z-50 w-80">
                  <Input
                    autoFocus
                    value={busca}
                    onChange={e => setBusca(e.target.value)}
                    placeholder="Nome, matrícula ou função..."
                    className="text-sm"
                  />
                  {busca && funcionariosFiltrados.length > 0 && (
                    <div className="mt-2 max-h-60 overflow-y-auto space-y-1">
                      {funcionariosFiltrados.slice(0, 15).map(f => {
                        const st = STATUS_CORES[f.status] || STATUS_CORES.ativo;
                        return (
                          <div key={f.id} className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 cursor-pointer"
                            onClick={() => navigate(createPageUrl('CadastroFuncionario') + '?id=' + f.id)}>
                            <div>
                              <p className="text-sm font-semibold text-slate-800">{f.nome}</p>
                              <p className="text-xs text-slate-500">{f.funcao || '—'} · {f.matricula || '—'}</p>
                            </div>
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${st.bg} ${st.text}`}>{st.label}</span>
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
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-sm font-semibold transition-all shadow-md shadow-purple-200">
              <UserPlus className="w-4 h-4" /> Novo Funcionário
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {/* Cards de Estatísticas */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              {[
                { icon: <Users className="w-5 h-5" />, label: 'Total', value: stats.total, color: 'from-purple-500 to-indigo-500', bg: 'bg-purple-50' },
                { icon: <UserCheck className="w-5 h-5" />, label: 'Ativos', value: stats.ativos, color: 'from-emerald-500 to-green-500', bg: 'bg-emerald-50' },
                { icon: <Calendar className="w-5 h-5" />, label: 'Férias', value: stats.ferias, color: 'from-amber-500 to-yellow-500', bg: 'bg-amber-50' },
                { icon: <UserX className="w-5 h-5" />, label: 'Afastados', value: stats.afastados, color: 'from-red-500 to-rose-500', bg: 'bg-red-50' },
              ].map((card, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                  className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-semibold text-slate-600">{card.label}</span>
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center`}>
                      <span className="text-white">{card.icon}</span>
                    </div>
                  </div>
                  <p className="text-3xl font-bold text-slate-800">{card.value}</p>
                </motion.div>
              ))}
            </div>

            {/* Status dos funcionários */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 mb-8 shadow-sm">
              <h2 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2">
                <Activity className="w-4 h-4 text-purple-600" /> Status dos Funcionários
              </h2>
              <div className="flex flex-wrap gap-2">
                {Object.entries(STATUS_CORES).map(([key, st]) => {
                  const count = funcionarios.filter(f => f.status === key).length;
                  return (
                    <div key={key} className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${st.bg} ${st.border}`}>
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: st.cor }} />
                      <span className={`text-sm font-semibold ${st.text}`}>{st.label}</span>
                      <span className="text-sm font-bold text-slate-600">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Cards de Setores */}
            <div className="mb-8">
              <h2 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-indigo-600" /> Setores
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {setores.map((setor, i) => {
                  const count = funcionarios.filter(f => f.setor_principal === setor.id).length;
                  return (
                    <motion.button key={setor.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                      onClick={() => navigate(createPageUrl('QuadroOperacional') + '?setor=' + setor.id)}
                      className="bg-white border border-slate-200 rounded-xl p-4 text-left hover:border-indigo-300 hover:shadow-md transition-all group">
                      <div className="flex items-center justify-between mb-2">
                        <div className="w-8 h-8 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                          <Briefcase className="w-4 h-4 text-indigo-600" />
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-400 transition-colors" />
                      </div>
                      <p className="text-sm font-bold text-slate-800 leading-tight">{setor.nome}</p>
                      <p className="text-xs text-slate-500 mt-1">{count} funcionário{count !== 1 ? 's' : ''}</p>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Últimas Movimentações */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm mb-8">
              <h2 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2">
                <History className="w-4 h-4 text-amber-600" /> Últimas Movimentações
              </h2>
              {historico.length === 0 ? (
                <p className="text-sm text-slate-400 text-center py-6">Nenhuma movimentação registrada</p>
              ) : (
                <div className="space-y-2">
                  {historico.slice(0, 10).map((h, i) => (
                    <div key={h.id || i} className="flex items-center gap-3 px-3 py-2 rounded-lg bg-slate-50 text-sm">
                      <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="font-semibold text-slate-800">{h.nome_funcionario}</span>
                      <span className="text-slate-400">→</span>
                      <span className="text-indigo-600 font-medium">{h.setor_destino || h.posto_destino}</span>
                      <span className="text-xs text-slate-400 ml-auto">
                        {h.data ? format(new Date(h.data + 'T12:00:00'), 'dd/MM') : ''} {h.hora || ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Ações Rápidas */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { icon: <LayoutGrid className="w-4 h-4" />, label: 'Quadro Operacional', rota: 'QuadroOperacional', color: 'from-indigo-500 to-purple-500' },
                { icon: <UserPlus className="w-4 h-4" />, label: 'Cadastrar Funcionário', rota: 'CadastroFuncionario', color: 'from-emerald-500 to-green-500' },
                { icon: <History className="w-4 h-4" />, label: 'Histórico Completo', rota: 'QuadroOperacional', color: 'from-amber-500 to-orange-500' },
                { icon: <FileText className="w-4 h-4" />, label: 'Relatórios', rota: 'QuadroOperacional', color: 'from-blue-500 to-cyan-500' },
              ].map((acao, i) => (
                <button key={i} onClick={() => navigate(createPageUrl(acao.rota))}
                  className="flex items-center gap-3 px-4 py-3 bg-white border border-slate-200 rounded-xl hover:shadow-md hover:border-slate-300 transition-all text-sm font-semibold text-slate-700">
                  <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${acao.color} flex items-center justify-center`}>
                    <span className="text-white">{acao.icon}</span>
                  </div>
                  {acao.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}