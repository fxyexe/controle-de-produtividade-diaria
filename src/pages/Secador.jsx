import React, { useState, useRef, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Save, Plus, Archive, Loader2, FileText, CheckCircle, ArrowLeft, Trash2, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import VerificarAcesso from '@/components/VerificarAcesso';
import TabelaItensSecador from '@/components/secador/TabelaItensSecador';
import ArquivoMortoSecador from '@/components/secador/ArquivoMortoSecador';
import EtiquetaSecador from '@/components/secador/EtiquetaSecador';

const SECADORES = ['INDUMEC', 'OMECO 01', 'OMECO 02', 'FEZER'];
const EQUIPES = ['A', 'B', 'C', 'D', 'E'];

const hoje = new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })
  .split('/').reverse().join('-');

export default function Secador() {
  const usuarioLogado = JSON.parse(localStorage.getItem('usuarioLogado') || '{}');
  const isAdmin = usuarioLogado?.tipo === 'admin';
  const isEncarregado = usuarioLogado?.tipo === 'encarregado_producao' || usuarioLogado?.tipo === 'encarregado_qualidade';

  const [secadorAtivo, setSecadorAtivo] = useState('INDUMEC');
  const [abaAtiva, setAbaAtiva] = useState('folhas');
  const [folhaAtual, setFolhaAtual] = useState(null);
  const [itens, setItens] = useState([]);
  const [operador, setOperador] = useState('');
  const [obs, setObs] = useState('');
  const [equipe, setEquipe] = useState('A');
  const [hasChanges, setHasChanges] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [itemParaImprimir, setItemParaImprimir] = useState(null);
  const autosaveRef = React.useRef(null);
  const itensRef = React.useRef(itens);
  const operadorRef = React.useRef(operador);
  const obsRef = React.useRef(obs);
  const folhaRef = React.useRef(folhaAtual);

  React.useEffect(() => { itensRef.current = itens; }, [itens]);
  React.useEffect(() => { operadorRef.current = operador; }, [operador]);
  React.useEffect(() => { obsRef.current = obs; }, [obs]);
  React.useEffect(() => { folhaRef.current = folhaAtual; }, [folhaAtual]);

  const queryClient = useQueryClient();

  const { data: folhas = [], isLoading } = useQuery({
    queryKey: ['secador-folhas', hoje, secadorAtivo],
    queryFn: () => base44.entities.FolhaSecador.filter({ data: hoje, secador: secadorAtivo, status: 'em_andamento' }, '-created_date', 20),
  });

  const { data: arquivo = [] } = useQuery({
    queryKey: ['secador-arquivo'],
    queryFn: () => base44.entities.FolhaSecador.filter({ status: 'finalizada' }, '-created_date', 300),
    enabled: abaAtiva === 'arquivo',
  });

  const carregarFolha = (folha) => {
    if (folhaAtual && hasChanges) {
      if (!window.confirm('Você tem alterações não salvas. Descartar e continuar?')) return;
    }
    setFolhaAtual(folha);
    setItens(folha.itens || []);
    setOperador(folha.operador || '');
    setObs(folha.obs || '');
    setEquipe(folha.equipe || 'A');
    setHasChanges(false);
  };

  const novaFolhaMutation = useMutation({
    mutationFn: () => base44.entities.FolhaSecador.create({
      data: hoje, secador: secadorAtivo, equipe, operador: operador || '',
      obs: '', status: 'em_andamento', itens: [],
    }),
    onSuccess: (nova) => {
      queryClient.invalidateQueries(['secador-folhas']);
      carregarFolha(nova);
      toast.success('Nova folha criada!');
    },
  });

  const handleChangeItens = (novosItens) => {
    setItens(novosItens);
    setHasChanges(true);
    if (autosaveRef.current) clearTimeout(autosaveRef.current);
    autosaveRef.current = setTimeout(async () => {
      const folha = folhaRef.current;
      if (!folha || folha.status === 'finalizada') return;
      try {
        await base44.entities.FolhaSecador.update(folha.id, {
          itens: novosItens,
          operador: operadorRef.current,
          obs: obsRef.current,
        });
        setHasChanges(false);
        queryClient.invalidateQueries(['secador-folhas']);
      } catch (e) { /* silencioso */ }
    }, 2000);
  };

  const salvar = async () => {
    if (!folhaAtual || salvando) return;
    setSalvando(true);
    try {
      await base44.entities.FolhaSecador.update(folhaAtual.id, { itens, operador, obs, equipe });
      setHasChanges(false);
      queryClient.invalidateQueries(['secador-folhas']);
      toast.success('Salvo com sucesso!');
    } catch (e) {
      toast.error('Erro ao salvar: ' + e.message);
    } finally { setSalvando(false); }
  };

  const finalizarMutation = useMutation({
    mutationFn: () => base44.entities.FolhaSecador.update(folhaAtual.id, {
      itens, operador, obs, equipe, status: 'finalizada',
    }),
    onSuccess: () => {
      queryClient.invalidateQueries(['secador-folhas']);
      setFolhaAtual(null);
      setItens([]);
      toast.success('Folha finalizada!');
    },
  });

  const excluirFolha = async () => {
    if (!window.confirm('Excluir esta folha?')) return;
    await base44.entities.FolhaSecador.delete(folhaAtual.id);
    queryClient.invalidateQueries(['secador-folhas']);
    setFolhaAtual(null);
    setItens([]);
  };

  const isFinalizada = folhaAtual?.status === 'finalizada';
  const totalM3 = itens.reduce((acc, it) => acc + (Number(it.m3) || 0), 0);

  return (
    <VerificarAcesso setor="secador">
      <div className="min-h-screen bg-background">

        {/* Header */}
        <div className="bg-card/90 backdrop-blur-sm border-b sticky top-0 z-10 print:hidden shadow-sm">
          <div className="px-4 py-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="flex items-center gap-3">
                <Link to={createPageUrl('Produtividade')}>
                  <Button variant="ghost" size="icon" className="h-8 w-8"><ArrowLeft className="w-4 h-4" /></Button>
                </Link>
                <div>
                  <h1 className="text-base font-bold text-foreground">Secador</h1>
                  <p className="text-xs text-muted-foreground">{format(new Date(), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 items-center">
                {/* Seletor equipe */}
                <Select value={equipe} onValueChange={setEquipe}>
                  <SelectTrigger className="h-8 text-xs w-28">
                    <SelectValue placeholder="Equipe" />
                  </SelectTrigger>
                  <SelectContent>
                    {EQUIPES.map(e => <SelectItem key={e} value={e}>Equipe {e}</SelectItem>)}
                  </SelectContent>
                </Select>

                <Button onClick={() => novaFolhaMutation.mutate()} disabled={novaFolhaMutation.isPending}
                  className="h-8 text-xs bg-blue-600 hover:bg-blue-700">
                  {novaFolhaMutation.isPending ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Plus className="w-3 h-3 mr-1" />}
                  Nova Folha
                </Button>

                {folhaAtual && !isFinalizada && hasChanges && (
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-red-100 border border-red-400 rounded-lg animate-pulse">
                    <span className="text-red-700 text-xs font-bold">⚠️ Não salvo!</span>
                  </div>
                )}

                {folhaAtual && !isFinalizada && (
                  <>
                    <Button onClick={salvar} disabled={salvando} className="h-8 text-xs bg-green-600 hover:bg-green-700">
                      {salvando ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Save className="w-3 h-3 mr-1" />}
                      Salvar
                    </Button>
                    <Button onClick={excluirFolha} variant="outline" className="h-8 text-xs border-red-300 text-red-700 hover:bg-red-50">
                      <Trash2 className="w-3 h-3 mr-1" /> Excluir
                    </Button>
                    <Button onClick={() => { if (window.confirm('Finalizar esta folha?')) finalizarMutation.mutate(); }}
                      disabled={finalizarMutation.isPending} variant="outline"
                      className="h-8 text-xs border-orange-300 text-orange-700 hover:bg-orange-50">
                      {finalizarMutation.isPending ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Archive className="w-3 h-3 mr-1" />}
                      Finalizar
                    </Button>
                  </>
                )}
                {folhaAtual && (
                  <Button onClick={() => window.print()} variant="outline" className="h-8 text-xs">
                    <Printer className="w-3 h-3 mr-1" /> Imprimir
                  </Button>
                )}
              </div>
            </div>

            {/* Abas Folhas / Arquivo */}
            <div className="flex gap-2 mt-3">
              <button onClick={() => setAbaAtiva('folhas')}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${abaAtiva === 'folhas' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                Folhas do Dia
              </button>
              {(isAdmin || isEncarregado) && (
                <button onClick={() => setAbaAtiva('arquivo')}
                  className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${abaAtiva === 'arquivo' ? 'bg-amber-700 text-white' : 'bg-amber-50 border border-amber-300 text-amber-700 hover:bg-amber-100'}`}>
                  <Archive className="w-3 h-3" /> Arquivo Morto
                </button>
              )}
            </div>

            {/* Seletor de secadores */}
            {abaAtiva === 'folhas' && (
              <div className="flex gap-1 mt-3 overflow-x-auto pb-1">
                {SECADORES.map(s => (
                  <button key={s} onClick={() => { setSecadorAtivo(s); setFolhaAtual(null); setItens([]); }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${secadorAtivo === s ? 'bg-slate-900 text-white shadow-md' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>
                    {s}
                  </button>
                ))}
              </div>
            )}

            {/* Lista de folhas do dia */}
            {abaAtiva === 'folhas' && folhas.length > 0 && (
              <div className="flex gap-1.5 mt-2 overflow-x-auto pb-1">
                {folhas.map((f, i) => (
                  <button key={f.id} onClick={() => carregarFolha(f)}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs whitespace-nowrap border transition-all ${folhaAtual?.id === f.id ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200 hover:border-blue-200'}`}>
                    <FileText className="w-3 h-3" />
                    Folha {i + 1}
                    {f.equipe && <span className="opacity-70">· Eq.{f.equipe}</span>}
                    {f.operador && <span className="opacity-70">· {f.operador}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Conteúdo */}
        <div className="px-4 py-4">

          {/* ARQUIVO MORTO */}
          {abaAtiva === 'arquivo' && (
            <ArquivoMortoSecador
              arquivo={arquivo}
              isAdmin={isAdmin}
              onVisualizar={(f) => {
                setAbaAtiva('folhas');
                setSecadorAtivo(f.secador);
                setTimeout(() => carregarFolha(f), 100);
              }}
            />
          )}

          {/* FOLHAS */}
          {abaAtiva === 'folhas' && (
            folhaAtual ? (
              <div id="secador-print">
                {/* Cabeçalho do documento */}
                <div className="flex items-start justify-between mb-4 border border-slate-300 rounded-lg p-3 bg-white">
                  <div className="flex items-center gap-3">
                    <img src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d5bf03adf_image.png"
                      alt="Brasnile" className="h-12 w-auto object-contain" />
                    <div>
                      <h2 className="text-lg font-bold text-slate-800 uppercase tracking-wide">
                        FOLHA DE PRODUÇÃO — SECADOR
                      </h2>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="px-2 py-0.5 bg-blue-600 text-white text-xs font-bold rounded-md">{folhaAtual.secador}</span>
                        <span className="px-2 py-0.5 bg-slate-700 text-white text-xs font-bold rounded-md">Equipe {folhaAtual.equipe}</span>
                        {isFinalizada && <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full border border-green-300">✓ Finalizada</span>}
                      </div>
                    </div>
                  </div>
                  <div className="text-right text-xs text-slate-600 border border-slate-300 rounded p-2 bg-slate-50">
                    <div className="font-bold text-sm">Total M³</div>
                    <div className="text-2xl font-bold text-green-700">{totalM3.toFixed(4)}</div>
                    <div className="text-slate-400">{itens.length} itens</div>
                  </div>
                </div>

                {/* Data / Operador / Equipe */}
                <div className="flex items-center gap-4 mb-4 p-2 border border-slate-200 rounded-lg bg-slate-50/50 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-700">Data:</span>
                    <span className="text-sm text-slate-800 font-semibold">
                      {format(new Date(folhaAtual.data + 'T12:00'), 'dd/MM/yyyy')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-700">Operador:</span>
                    {isFinalizada ? (
                      <span className="text-sm text-slate-800">{operador || '—'}</span>
                    ) : (
                      <Input value={operador} onChange={e => { setOperador(e.target.value); setHasChanges(true); }}
                        className="h-7 text-sm w-48" placeholder="Nome do operador" />
                    )}
                  </div>
                  {!isFinalizada && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-700">Equipe:</span>
                      <Select value={equipe} onValueChange={v => { setEquipe(v); setHasChanges(true); }}>
                        <SelectTrigger className="h-7 text-xs w-24"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {EQUIPES.map(e => <SelectItem key={e} value={e}>Equipe {e}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>

                {/* Tabela de itens */}
                <div className="bg-white border border-slate-300 rounded-lg p-3 overflow-hidden mb-4">
                  <TabelaItensSecador
                    itens={itens}
                    onChange={isFinalizada ? () => {} : handleChangeItens}
                    readOnly={isFinalizada && !isAdmin && !isEncarregado}
                    onImprimirItem={(item) => setItemParaImprimir(item)}
                    folha={folhaAtual}
                  />
                </div>

                {/* OBS */}
                <div className="border border-slate-300 rounded-lg p-3 bg-white">
                  <div className="text-sm font-semibold text-slate-700 mb-1">Observações:</div>
                  {isFinalizada ? (
                    <p className="text-sm text-slate-700 whitespace-pre-wrap min-h-[40px]">{obs || '—'}</p>
                  ) : (
                    <textarea value={obs} onChange={e => { setObs(e.target.value); setHasChanges(true); }}
                      rows={3} className="w-full text-sm border border-slate-200 rounded p-2 resize-none focus:outline-none focus:ring-1 focus:ring-blue-400"
                      placeholder="Observações..." />
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-card border border-border rounded-lg p-10 text-center">
                <div className="w-14 h-14 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <FileText className="w-7 h-7 text-blue-600" />
                </div>
                <h2 className="text-lg font-bold text-foreground mb-1">Secador — {secadorAtivo}</h2>
                <p className="text-sm text-muted-foreground mb-5">
                  {folhas.length === 0
                    ? 'Nenhuma folha aberta hoje. Crie uma nova.'
                    : `${folhas.length} folha(s) abertas. Selecione uma acima ou crie nova.`}
                </p>
                <Button onClick={() => novaFolhaMutation.mutate()} disabled={novaFolhaMutation.isPending}
                  className="bg-blue-600 hover:bg-blue-700">
                  {novaFolhaMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
                  Nova Folha
                </Button>
              </div>
            )
          )}
        </div>

        {/* Etiqueta de impressão */}
        {itemParaImprimir && (
          <EtiquetaSecador
            item={itemParaImprimir}
            folha={{ ...folhaAtual, operador }}
            onClose={() => setItemParaImprimir(null)}
          />
        )}
      </div>

      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 10mm; }
          .print\\:hidden, header, nav, aside, .sticky { display: none !important; }
          body { background: white !important; }
          table { font-size: 8px !important; }
          th, td { padding: 1px 2px !important; font-size: 8px !important; }
          input { border: none !important; background: transparent !important; }
        }
      `}</style>
    </VerificarAcesso>
  );
}