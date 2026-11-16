import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Search, Eye, RotateCcw, Trash2, ChevronDown, CheckCircle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import VisualizarFolhaSecador from '@/components/secador/VisualizarFolhaSecador';

const SECADORES = ['Todos', 'INDUMEC', 'OMECO 01', 'OMECO 02', 'FEZER'];
const EQUIPES = ['Todas', 'A', 'B', 'C', 'D', 'E'];

export default function ArquivoMortoSecador({ arquivo = [], isAdmin }) {
  const queryClient = useQueryClient();
  const [busca, setBusca] = useState('');
  const [filtroSecador, setFiltroSecador] = useState('Todos');
  const [filtroEquipe, setFiltroEquipe] = useState('Todas');
  const [executando, setExecutando] = useState(null);
  const [folhaSelecionada, setFolhaSelecionada] = useState(null);

  const reabrir = async (f) => {
    if (!window.confirm('Reabrir esta folha?')) return;
    setExecutando(f.id);
    try {
      await base44.entities.FolhaSecador.update(f.id, { status: 'em_andamento' });
      queryClient.invalidateQueries(['secador-arquivo']);
      queryClient.invalidateQueries(['secador-folhas']);
    } finally { setExecutando(null); }
  };

  const excluir = async (f) => {
    if (!window.confirm('Excluir permanentemente esta folha?')) return;
    setExecutando(f.id);
    try {
      await base44.entities.FolhaSecador.delete(f.id);
      queryClient.invalidateQueries(['secador-arquivo']);
    } finally { setExecutando(null); }
  };

  const filtradas = arquivo.filter(f => {
    const dataStr = f.data ? format(new Date(f.data + 'T12:00'), 'dd/MM/yyyy') : '';
    const matchBusca = !busca ||
      dataStr.includes(busca) ||
      (f.operador || '').toLowerCase().includes(busca.toLowerCase());
    const matchSec = filtroSecador === 'Todos' || f.secador === filtroSecador;
    const matchEq = filtroEquipe === 'Todas' || f.equipe === filtroEquipe;
    return matchBusca && matchSec && matchEq;
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-bold text-slate-700 flex items-center gap-2">
          Arquivo Morto
          <span className="text-xs font-normal text-slate-400">({filtradas.length} de {arquivo.length} folhas)</span>
        </h2>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="relative flex-1 min-w-40 max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <Input value={busca} onChange={e => setBusca(e.target.value)}
            placeholder="Buscar por data ou operador..." className="pl-8 h-8 text-xs" />
        </div>
        <Select value={filtroSecador} onValueChange={setFiltroSecador}>
          <SelectTrigger className="h-8 text-xs w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            {SECADORES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filtroEquipe} onValueChange={setFiltroEquipe}>
          <SelectTrigger className="h-8 text-xs w-32"><SelectValue /></SelectTrigger>
          <SelectContent>
            {EQUIPES.map(e => <SelectItem key={e} value={e}>Equipe {e}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {filtradas.length === 0 ? (
        <div className="text-center py-16 text-slate-400 text-sm">Nenhuma folha finalizada encontrada.</div>
      ) : (
        <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <div className="divide-y divide-slate-100">
            {filtradas.map(f => {
              const totalM3 = (f.itens || []).reduce((acc, it) => acc + (Number(it.m3) || 0), 0);
              return (
                <div key={f.id} className="flex items-center justify-between px-4 py-2.5 bg-white hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-3 flex-wrap">
                    <CheckCircle className="w-3.5 h-3.5 text-green-500 shrink-0" />
                    <span className="text-sm font-medium text-slate-800">
                      {f.data ? format(new Date(f.data + 'T12:00'), 'dd/MM/yyyy', { locale: ptBR }) : '—'}
                    </span>
                    <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs font-bold rounded-md">{f.secador}</span>
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-xs font-bold rounded-md">Equipe {f.equipe}</span>
                    {f.operador && <span className="text-xs text-slate-400">· {f.operador}</span>}
                    <span className="text-xs text-green-700 font-semibold">{totalM3.toFixed(4)} m³</span>
                    <span className="text-xs text-slate-400">{(f.itens || []).length} itens</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => setFolhaSelecionada(f)}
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
        </div>
      )}

      <VisualizarFolhaSecador folha={folhaSelecionada} onFechar={() => setFolhaSelecionada(null)} />
    </div>
  );
}