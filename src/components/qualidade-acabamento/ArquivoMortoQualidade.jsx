import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';

const COR_PALETTE = [
  { bg: 'bg-blue-200', text: 'text-blue-900', border: 'border-blue-400' },
  { bg: 'bg-green-200', text: 'text-green-900', border: 'border-green-400' },
  { bg: 'bg-purple-200', text: 'text-purple-900', border: 'border-purple-400' },
  { bg: 'bg-pink-200', text: 'text-pink-900', border: 'border-pink-500' },
  { bg: 'bg-orange-200', text: 'text-orange-900', border: 'border-orange-400' },
  { bg: 'bg-teal-200', text: 'text-teal-900', border: 'border-teal-400' },
  { bg: 'bg-red-200', text: 'text-red-900', border: 'border-red-400' },
  { bg: 'bg-indigo-200', text: 'text-indigo-900', border: 'border-indigo-400' },
  { bg: 'bg-lime-200', text: 'text-lime-900', border: 'border-lime-500' },
  { bg: 'bg-cyan-200', text: 'text-cyan-900', border: 'border-cyan-400' },
  { bg: 'bg-rose-200', text: 'text-rose-900', border: 'border-rose-400' },
  { bg: 'bg-amber-200', text: 'text-amber-900', border: 'border-amber-400' },
];

function corPorNome(nome) {
  if (!nome) return COR_PALETTE[0];
  let hash = 0;
  for (let i = 0; i < nome.length; i++) hash = nome.charCodeAt(i) + ((hash << 5) - hash);
  return COR_PALETTE[Math.abs(hash) % COR_PALETTE.length];
}
import { useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Lock, CheckCircle, RotateCcw, Trash2, Eye, ChevronDown, Search } from 'lucide-react';
import { Input } from "@/components/ui/input";

const TIPOS = [
  { key: 'esquadrejadeira', label: 'Esquadrejadeira', codigo: 'RQ-08' },
  { key: 'lixadeira', label: 'Lixadeira', codigo: 'RQ-09' },
  { key: 'produto_acabado', label: 'Produto Acabado', codigo: 'RQ-10' },
  { key: 'formao', label: 'Formão', codigo: 'RQ-11' },
  { key: 'prensa', label: 'Prensa', codigo: 'RQ-12' },
];

export default function ArquivoMortoQualidade({ arquivoMorto = [], isAdmin, isEncarregado, onVisualizar }) {
  const queryClient = useQueryClient();
  const [busca, setBusca] = useState('');
  const [turnoFiltro, setTurnoFiltro] = useState('todos');
  const [tiposExpandidos, setTiposExpandidos] = useState({});

  const toggleTipo = (key) =>
    setTiposExpandidos(prev => ({ ...prev, [key]: !prev[key] }));

  const reabrir = async (f) => {
    if (!window.confirm('Reabrir esta folha?')) return;
    await base44.entities.FolhaQualidadeAcabamento.update(f.id, { status: 'em_andamento' });
    queryClient.invalidateQueries(['qualidade-acabamento-arquivo']);
    queryClient.invalidateQueries(['qualidade-acabamento']);
  };

  const excluir = async (f) => {
    if (!window.confirm('Excluir permanentemente?')) return;
    await base44.entities.FolhaQualidadeAcabamento.delete(f.id);
    queryClient.invalidateQueries(['qualidade-acabamento-arquivo']);
  };

  const alterarTurno = async (f) => {
    const novoTurno = (f.turno || 'dia') === 'dia' ? 'noite' : 'dia';
    await base44.entities.FolhaQualidadeAcabamento.update(f.id, { turno: novoTurno });
    queryClient.invalidateQueries(['qualidade-acabamento-arquivo']);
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

  return (
    <div>
      {/* Cabeçalho */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-bold text-slate-700 flex items-center gap-2">
          <Lock className="w-4 h-4 text-amber-600" />
          Arquivo Morto
          <span className="text-xs font-normal text-slate-400">({totalGeral} folha{totalGeral !== 1 ? 's' : ''})</span>
        </h2>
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
                      return (
                        <div key={f.id} className="flex items-center justify-between px-4 py-2.5 bg-white hover:bg-slate-50 transition-colors">
                          <div className="flex items-center gap-3">
                            <CheckCircle className="w-3.5 h-3.5 text-green-500 shrink-0" />
                            <div>
                              <span className="text-sm font-medium text-slate-800">
                                {f.data ? format(new Date(f.data + 'T12:00'), "dd/MM/yyyy", { locale: ptBR }) : '—'}
                              </span>
                              {f.responsavel && (
                                <span className="ml-2 text-xs text-slate-400">· {f.responsavel}</span>
                              )}
                              {f.editado_por && (() => {
                                const cor = corPorNome(f.editado_por);
                                return (
                                  <span className={`ml-2 text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${cor.bg} ${cor.text} ${cor.border}`}>
                                    ✏️ {f.editado_por}
                                  </span>
                                );
                              })()}
                            </div>
                            <button
                              onClick={() => isAdmin && alterarTurno(f)}
                              title={isAdmin ? 'Clique para alternar turno' : ''}
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full transition-opacity ${turno === 'noite' ? 'bg-slate-700 text-white' : 'bg-amber-400 text-amber-900'} ${isAdmin ? 'cursor-pointer hover:opacity-75' : 'cursor-default'}`}>
                              {turno === 'noite' ? '🌙' : '☀️'} {turno === 'noite' ? 'Noite' : 'Dia'}
                            </button>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button onClick={() => onVisualizar(f)}
                              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 text-xs font-medium hover:bg-blue-100 transition-colors">
                              <Eye className="w-3 h-3" /> Ver
                            </button>
                            {isAdmin && (
                              <>
                                <button onClick={() => reabrir(f)}
                                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-xs font-medium hover:bg-amber-100 transition-colors">
                                  <RotateCcw className="w-3 h-3" /> Reabrir
                                </button>
                                <button onClick={() => excluir(f)}
                                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium hover:bg-red-100 transition-colors">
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
    </div>
  );
}