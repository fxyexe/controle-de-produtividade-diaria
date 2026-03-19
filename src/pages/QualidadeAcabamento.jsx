import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Plus, Save, CheckCircle, RotateCcw, Printer, ArrowLeft, Loader2, ClipboardList
} from "lucide-react";
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';
import VerificarAcesso from '@/components/VerificarAcesso';
import FolhaEsquadrejadeira from '@/components/qualidade-acabamento/FolhaEsquadrejadeira';
import FolhaLixadeira from '@/components/qualidade-acabamento/FolhaLixadeira';
import FolhaProdutoAcabado from '@/components/qualidade-acabamento/FolhaProdutoAcabado';
import FolhaFormao from '@/components/qualidade-acabamento/FolhaFormao';

const TIPOS = [
  { key: 'esquadrejadeira', label: 'Esquadrejadeira', codigo: 'RQ-10' },
  { key: 'lixadeira', label: 'Lixadeira', codigo: 'RQ-11' },
  { key: 'produto_acabado', label: 'Produto Acabado', codigo: 'RQ-17' },
  { key: 'formao', label: 'Formão', codigo: 'RQ-09' },
];

const hoje = format(new Date(), 'yyyy-MM-dd');

export default function QualidadeAcabamento() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [tipoAtivo, setTipoAtivo] = useState('esquadrejadeira');
  const [folhaEditando, setFolhaEditando] = useState(null); // { tipo, dados }
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    const u = localStorage.getItem('usuarioLogado');
    if (u) setUser(JSON.parse(u));
  }, []);

  const isAdmin = user?.tipo === 'admin';

  const { data: folhas = [], isLoading, refetch } = useQuery({
    queryKey: ['qualidade-acabamento', hoje],
    queryFn: () => base44.entities.FolhaQualidadeAcabamento.filter({ data: hoje }, '-created_date', 50),
  });

  const folhaDoDia = (tipo) => folhas.find(f => f.tipo === tipo && f.data === hoje);

  const criarMutation = useMutation({
    mutationFn: (tipo) => base44.entities.FolhaQualidadeAcabamento.create({
      data: hoje,
      tipo,
      responsavel: user?.nome_completo || '',
      status: 'em_andamento',
    }),
    onSuccess: (nova) => {
      queryClient.invalidateQueries(['qualidade-acabamento', hoje]);
      setFolhaEditando({ tipo: nova.tipo, dados: nova });
      toast.success('Folha criada!');
    }
  });

  const salvarMutation = useMutation({
    mutationFn: ({ id, dados }) => base44.entities.FolhaQualidadeAcabamento.update(id, dados),
    onSuccess: () => {
      queryClient.invalidateQueries(['qualidade-acabamento', hoje]);
      toast.success('Salvo!');
    }
  });

  const finalizarMutation = useMutation({
    mutationFn: (id) => base44.entities.FolhaQualidadeAcabamento.update(id, { status: 'finalizada' }),
    onSuccess: () => {
      queryClient.invalidateQueries(['qualidade-acabamento', hoje]);
      setFolhaEditando(null);
      toast.success('Folha finalizada!');
    }
  });

  const reabrirMutation = useMutation({
    mutationFn: (id) => base44.entities.FolhaQualidadeAcabamento.update(id, { status: 'em_andamento' }),
    onSuccess: () => {
      queryClient.invalidateQueries(['qualidade-acabamento', hoje]);
      toast.success('Folha reaberta!');
    }
  });

  const handleChange = (campo) => {
    if (!folhaEditando) return;
    setFolhaEditando(prev => ({ ...prev, dados: { ...prev.dados, ...campo } }));
  };

  const handleSalvar = async () => {
    if (!folhaEditando?.dados?.id) return;
    setSalvando(true);
    await salvarMutation.mutateAsync({ id: folhaEditando.dados.id, dados: folhaEditando.dados });
    setSalvando(false);
  };

  const abrirFolha = (folha) => {
    setFolhaEditando({ tipo: folha.tipo, dados: { ...folha } });
    setTipoAtivo(folha.tipo);
  };

  const tipoInfo = TIPOS.find(t => t.key === tipoAtivo);

  return (
    <VerificarAcesso setor="acabamento">
      <div className="min-h-screen bg-slate-50">
        {/* Header */}
        <div className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm print:hidden">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link to={createPageUrl('Acabamento')}>
                <Button variant="ghost" size="icon"><ArrowLeft className="w-5 h-5" /></Button>
              </Link>
              <div className="flex items-center gap-2">
                <ClipboardList className="w-6 h-6 text-blue-600" />
                <div>
                  <h1 className="text-xl font-bold text-slate-800">Qualidade - Acabamento</h1>
                  <p className="text-xs text-slate-500">{format(new Date(), "dd/MM/yyyy - EEEE", { locale: ptBR })}</p>
                </div>
              </div>
            </div>
            {folhaEditando && (
              <div className="flex gap-2">
                <Button onClick={handleSalvar} disabled={salvando} size="sm" className="bg-blue-600 hover:bg-blue-700">
                  {salvando ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Save className="w-4 h-4 mr-1" />}
                  Salvar
                </Button>
                {folhaEditando.dados.status === 'em_andamento' && isAdmin && (
                  <Button onClick={() => finalizarMutation.mutate(folhaEditando.dados.id)} size="sm" className="bg-green-600 hover:bg-green-700">
                    <CheckCircle className="w-4 h-4 mr-1" /> Finalizar
                  </Button>
                )}
                {folhaEditando.dados.status === 'finalizada' && isAdmin && (
                  <Button onClick={() => reabrirMutation.mutate(folhaEditando.dados.id)} variant="outline" size="sm">
                    <RotateCcw className="w-4 h-4 mr-1" /> Reabrir
                  </Button>
                )}
                <Button onClick={() => window.print()} variant="outline" size="sm">
                  <Printer className="w-4 h-4 mr-1" /> Imprimir
                </Button>
                <Button onClick={() => setFolhaEditando(null)} variant="outline" size="sm">
                  Fechar
                </Button>
              </div>
            )}
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 py-6">
          {/* Tabs por tipo */}
          <Tabs value={tipoAtivo} onValueChange={setTipoAtivo}>
            <TabsList className="mb-6 print:hidden">
              {TIPOS.map(t => {
                const folha = folhaDoDia(t.key);
                return (
                  <TabsTrigger key={t.key} value={t.key} className="flex items-center gap-2">
                    {t.label}
                    {folha && (
                      <span className={`w-2 h-2 rounded-full ${folha.status === 'finalizada' ? 'bg-green-500' : 'bg-amber-400'}`} />
                    )}
                  </TabsTrigger>
                );
              })}
            </TabsList>

            {TIPOS.map(t => {
              const folha = folhaDoDia(t.key);
              const isEditandoEste = folhaEditando?.tipo === t.key;

              return (
                <TabsContent key={t.key} value={t.key}>
                  {!folha && !isEditandoEste && (
                    <Card className="max-w-md mx-auto mt-8">
                      <CardContent className="p-8 text-center">
                        <ClipboardList className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                        <h2 className="text-lg font-semibold text-slate-700 mb-2">Nenhuma folha para hoje</h2>
                        <p className="text-sm text-slate-500 mb-6">Crie a folha de {t.label} ({t.codigo}) para o dia de hoje.</p>
                        <Button onClick={() => criarMutation.mutate(t.key)} disabled={criarMutation.isPending} className="bg-blue-600 hover:bg-blue-700">
                          {criarMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                          Criar Folha de Hoje
                        </Button>
                      </CardContent>
                    </Card>
                  )}

                  {folha && !isEditandoEste && (
                    <Card className="max-w-md mx-auto mt-8">
                      <CardContent className="p-6 text-center">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3 ${folha.status === 'finalizada' ? 'bg-green-100' : 'bg-amber-100'}`}>
                          <ClipboardList className={`w-6 h-6 ${folha.status === 'finalizada' ? 'text-green-600' : 'text-amber-600'}`} />
                        </div>
                        <h2 className="text-lg font-semibold text-slate-700 mb-1">
                          Folha {t.codigo} — {format(new Date(folha.data + 'T12:00:00'), 'dd/MM/yyyy')}
                        </h2>
                        <p className={`text-sm font-medium mb-4 ${folha.status === 'finalizada' ? 'text-green-600' : 'text-amber-600'}`}>
                          {folha.status === 'finalizada' ? '✅ Finalizada' : '🔄 Em andamento'}
                        </p>
                        <Button onClick={() => abrirFolha(folha)} className="bg-blue-600 hover:bg-blue-700">
                          Abrir Folha
                        </Button>
                      </CardContent>
                    </Card>
                  )}

                  {isEditandoEste && folhaEditando && (
                    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                      {/* Cabeçalho da folha */}
                      <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-200 print:flex">
                        <div className="flex items-center gap-4">
                          <img src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d5bf03adf_image.png"
                            alt="Brasnile" className="h-10 w-auto object-contain" />
                          <div>
                            <h2 className="text-lg font-bold text-slate-800">RELATÓRIO {t.label.toUpperCase()} — {t.codigo}</h2>
                            <div className="flex gap-4 text-sm text-slate-600 mt-1">
                              <span>Data: {format(new Date(folhaEditando.dados.data + 'T12:00:00'), 'dd/MM/yyyy')}</span>
                              <span className="flex items-center gap-1">
                                Responsável:
                                <Input
                                  value={folhaEditando.dados.responsavel || ''}
                                  onChange={e => handleChange({ responsavel: e.target.value })}
                                  readOnly={folhaEditando.dados.status === 'finalizada' && !isAdmin}
                                  className="h-7 text-sm ml-1 w-40 border-b border-t-0 border-l-0 border-r-0 rounded-none px-1"
                                />
                              </span>
                            </div>
                          </div>
                        </div>
                        {folhaEditando.dados.status === 'finalizada' && (
                          <span className="bg-green-100 text-green-700 text-xs font-semibold px-3 py-1 rounded-full">✅ Finalizada</span>
                        )}
                      </div>

                      {/* Componente da folha */}
                      {t.key === 'esquadrejadeira' && (
                        <FolhaEsquadrejadeira
                          folha={folhaEditando.dados}
                          onChange={handleChange}
                          readOnly={folhaEditando.dados.status === 'finalizada' && !isAdmin}
                        />
                      )}
                      {t.key === 'lixadeira' && (
                        <FolhaLixadeira
                          folha={folhaEditando.dados}
                          onChange={handleChange}
                          readOnly={folhaEditando.dados.status === 'finalizada' && !isAdmin}
                        />
                      )}
                      {t.key === 'produto_acabado' && (
                        <FolhaProdutoAcabado
                          folha={folhaEditando.dados}
                          onChange={handleChange}
                          readOnly={folhaEditando.dados.status === 'finalizada' && !isAdmin}
                        />
                      )}
                      {t.key === 'formao' && (
                        <FolhaFormao
                          folha={folhaEditando.dados}
                          onChange={handleChange}
                          readOnly={folhaEditando.dados.status === 'finalizada' && !isAdmin}
                        />
                      )}

                      {/* OBS */}
                      <div className="mt-4 pt-3 border-t border-slate-200">
                        <label className="text-sm font-medium text-slate-700 block mb-1">OBS:</label>
                        <textarea
                          value={folhaEditando.dados.obs || ''}
                          onChange={e => handleChange({ obs: e.target.value })}
                          readOnly={folhaEditando.dados.status === 'finalizada' && !isAdmin}
                          rows={3}
                          className="w-full border border-slate-300 rounded p-2 text-sm resize-none"
                        />
                      </div>
                      <div className="mt-4 text-center text-sm text-slate-500 border-t border-slate-300 pt-3">
                        _________________________________<br />Assinatura responsável do setor
                      </div>
                    </div>
                  )}
                </TabsContent>
              );
            })}
          </Tabs>
        </div>
      </div>

      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 10mm; }
          .print\\:hidden { display: none !important; }
          body { background: white; }
        }
      `}</style>
    </VerificarAcesso>
  );
}