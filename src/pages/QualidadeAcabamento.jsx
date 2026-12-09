import React, { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Save, Plus, Archive, Loader2, FileText, CheckCircle, ArrowLeft, Trash2, Pencil, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import VerificarAcesso from '@/components/VerificarAcesso';
import AvisoVisualizacao from '@/components/qualidade-acabamento/AvisoVisualizacao';

import FolhaEsquadrejadeira from '@/components/qualidade-acabamento/FolhaEsquadrejadeira';
import ArquivoMortoQualidade from '@/components/qualidade-acabamento/ArquivoMortoQualidade';
import FolhaProdutoAcabado from '@/components/qualidade-acabamento/FolhaProdutoAcabado.jsx';
import FolhaLixadeiraV2 from '@/components/qualidade-acabamento/FolhaLixadeiraV2.jsx';
import FolhaFormaoV2 from '@/components/qualidade-acabamento/FolhaFormaoV2.jsx';
import FolhaPrensasV2 from '@/components/qualidade-acabamento/FolhaPrensasV2.jsx';
import AssinaturaModal from '@/components/qualidade-acabamento/AssinaturaModal';
import AssinaturaFolha from '@/components/qualidade-acabamento/AssinaturaFolha';
import TabelasEspecificacoesLixadeira from '@/components/qualidade-acabamento/TabelasEspecificacoesLixadeira';
import OfflineBanner from '@/components/OfflineBanner';
import { useOfflineSync } from '@/hooks/useOfflineSync';
import BotaoExportarTipoDrive from '@/components/qualidade-acabamento/BotaoExportarTipoDrive';
import ModalSelecionarSalvar from '@/components/qualidade-acabamento/ModalSelecionarSalvar';


const TIPOS = [
  { key: 'esquadrejadeira', label: 'Esquadrejadeira', titulo: 'RELATÓRIO ESQUADREJADEIRA', codigo: 'RQ-10', rev: 'Revisão: 06', data: '24/09/2026' },
  { key: 'lixadeira', label: 'Lixadeira', titulo: 'RELATÓRIO LIXADEIRA', codigo: 'RQ-11', rev: 'Revisão: 09', data: '24/09/2026', aprovado: 'Tayrine' },
  { key: 'produto_acabado', label: 'Produto Acabado', titulo: 'RELATÓRIO DE PRODUTO ACABADO', codigo: 'RQ-12', rev: 'Revisão: 14', data: '24/09/2026', aprovado: 'Tayrine' },
  { key: 'formao', label: 'Formão', titulo: 'RELATÓRIO DE FORMÃO', codigo: 'RQ-09', rev: 'Revisão: 04', data: '24/09/2026' },
  { key: 'prensa', label: 'Prensa', titulo: 'RELATÓRIO PRENSA', codigo: 'RQ-08', rev: 'Revisão: 07', data: '24/09/2026', aprovado: 'Tayrine' },
];

// Folhas com data a partir de 24/09/2026 usam as revisões novas de RQ; anteriores (ex.: Arquivo Morto) mantêm as antigas
const DATA_NOVOS_RQ = '2026-09-24';
const RQ_ANTIGOS = {
  esquadrejadeira: { titulo: 'RELATÓRIO ESQUADREJADEIRA', rev: 'Revisão: 05', data: '18/04/2024' },
  lixadeira: { titulo: 'RELATÓRIO LIXADEIRA', rev: 'Revisão: 08', data: '27/06/2025' },
  produto_acabado: { titulo: 'RELATÓRIO DE PRODUTO ACABADO', rev: 'Revisão: 13', data: '04/05/2026' },
  formao: { titulo: 'RELATÓRIO DE FORMÃO', rev: 'Revisão: 03', data: '19/08/2024' },
  prensa: { titulo: 'RELATÓRIO PRENSAS', rev: 'Revisão: 06', data: '08/07/2024' },
};
const getRqDoc = (tipoInfo, folha) => {
  const antigo = folha && (folha.data || '') < DATA_NOVOS_RQ ? RQ_ANTIGOS[tipoInfo?.key] : null;
  return {
    titulo: antigo?.titulo || tipoInfo?.titulo,
    rev: antigo?.rev || tipoInfo?.rev,
    data: antigo?.data || tipoInfo?.data,
  };
};

const CAMPO_REGISTROS = {
  esquadrejadeira: 'registros_esquadrejadeira',
  lixadeira: 'registros_lixadeira_v2',
  produto_acabado: 'registros_produto_acabado',
  formao: 'registros_formao_v2',
  prensa: 'registros_prensa_v2',
};

// Data sempre baseada no horário de Brasília (UTC-3), independente do relógio do dispositivo
const hoje = new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }).split('/').reverse().join('-');

export default function QualidadeAcabamento() {
  const usuarioLogado = JSON.parse(localStorage.getItem('usuarioLogado') || '{}');
  const user = usuarioLogado;
  const isAdmin = usuarioLogado?.tipo === 'admin';
  const [tipoAtivo, setTipoAtivo] = useState('esquadrejadeira');
  const [turnoAtivo, setTurnoAtivo] = useState('dia');
  const [folhaAtual, setFolhaAtual] = useState(null);
  const [responsavel, setResponsavel] = useState('');
  const [obs, setObs] = useState('');
  const [registros, setRegistros] = useState([]);
  const [hasChanges, setHasChanges] = useState(false);
  const [showAssinatura, setShowAssinatura] = useState(false);
  const [assinaturaLote, setAssinaturaLote] = useState(null);
  const [salvandoDrive, setSalvandoDrive] = useState(false);
  const [showSelecionarSalvar, setShowSelecionarSalvar] = useState(false);
  const [fechandoLote, setFechandoLote] = useState(false);
  const printRef = React.useRef(null);

  const [celulasEditadas, setCelulasEditadas] = useState([]);
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);
  const [modoEdicaoFinalizada, setModoEdicaoFinalizada] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState('idle'); // 'idle' | 'saving' | 'saved' | 'error'
  const alertTimeoutRef = React.useRef(null);
  const autosaveTimerRef = React.useRef(null);
  const savedStatusTimerRef = React.useRef(null);
  // Refs to always have latest values in async functions
  const registrosRef = React.useRef(registros);
  const responsavelRef = React.useRef(responsavel);
  const obsRef = React.useRef(obs);
  const folhaAtualRef = React.useRef(folhaAtual);
  const salvandoRef = React.useRef(false);
  const hasChangesRef = React.useRef(false);

  React.useEffect(() => { registrosRef.current = registros; }, [registros]);
  React.useEffect(() => { responsavelRef.current = responsavel; }, [responsavel]);
  React.useEffect(() => { obsRef.current = obs; }, [obs]);
  React.useEffect(() => { folhaAtualRef.current = folhaAtual; }, [folhaAtual]);
  React.useEffect(() => { hasChangesRef.current = hasChanges; }, [hasChanges]);

  // Cleanup de timers no unmount
  React.useEffect(() => {
    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
      if (alertTimeoutRef.current) clearTimeout(alertTimeoutRef.current);
      if (savedStatusTimerRef.current) clearTimeout(savedStatusTimerRef.current);
    };
  }, []);

  const [abaAtiva, setAbaAtiva] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('aba') === 'arquivo' ? 'arquivo' : 'folhas';
  });

  const queryClient = useQueryClient();
  const { isOnline, isSyncing, pendingCount, registerSaveFn, queueSave, clearQueue } = useOfflineSync();

  // Register save function for sync
  useEffect(() => {
    registerSaveFn('FolhaQualidadeAcabamento', (id, data) =>
      base44.entities.FolhaQualidadeAcabamento.update(id, data)
    );
  }, [registerSaveFn]);

  const { data: folhas = [], isLoading } = useQuery({
    queryKey: ['qualidade-acabamento', tipoAtivo],
    queryFn: () => base44.entities.FolhaQualidadeAcabamento.filter({ tipo: tipoAtivo, status: 'em_andamento' }, '-created_date', 20),
    refetchInterval: 30000,
  });

  // Atualização em tempo real via subscription
  // NÃO sobrescreve o estado local durante a edição — apenas invalida as queries
  // para manter a lista atualizada. A sobrescrita causava perda de dados quando
  // o autosave terminava e o evento chegava antes do hasChanges ser atualizado.
  useEffect(() => {
    const unsubscribe = base44.entities.FolhaQualidadeAcabamento.subscribe(() => {
      // Só a lista de folhas abertas é recarregada aqui. O Arquivo Morto tem
      // milhares de folhas (leitura pesada) e não pode ser recarregado a cada
      // autosave — isso estourava o limite de leitura de dados do aplicativo.
      queryClient.invalidateQueries({ queryKey: ['qualidade-acabamento'] });
    });
    return () => unsubscribe();
  }, [queryClient]);

  const { data: arquivoMorto = [], isLoading: isLoadingArquivo } = useQuery({
    queryKey: ['qualidade-acabamento-arquivo'],
    queryFn: () => base44.entities.FolhaQualidadeAcabamento.filter({ status: 'finalizada' }, '-created_date', 2000),
    enabled: abaAtiva === 'arquivo' && (isAdmin || (user?.tipo === 'encarregado_qualidade' || user?.tipo === 'encarregado_producao')),
    staleTime: 5 * 60 * 1000,
  });

  // Assinatura padrão cadastrada pelo IT Developer (uso exclusivo dele)
  const { data: configSistema = [] } = useQuery({
    queryKey: ['config-sistema'],
    queryFn: () => base44.entities.ConfigSistema.list(),
  });
  const assinaturaPadraoCadastrada = !!configSistema?.[0]?.assinatura_padrao_cadastrada;

  const salvarImediato = async (folha, regs, resp, observacao, tipo) => {
    if (!folha || folha.status === 'finalizada') return;
    try {
      await base44.entities.FolhaQualidadeAcabamento.update(folha.id, {
        responsavel: resp,
        obs: observacao,
        [CAMPO_REGISTROS[tipo]]: regs,
      });
      queryClient.invalidateQueries({ queryKey: ['qualidade-acabamento'] });
    } catch (e) {
      queueSave('FolhaQualidadeAcabamento', folha.id, {
        responsavel: resp,
        obs: observacao,
        [CAMPO_REGISTROS[tipo]]: regs,
      });
    }
  };

  const carregarFolha = async (folha) => {
    if (folhaAtual && hasChanges && folhaAtual.status !== 'finalizada') {
      const confirmar = window.confirm('Você tem alterações não salvas. Descartar e continuar?');
      if (!confirmar) return;
    }
    setFolhaAtual(folha);
    // Sincroniza o seletor de turno com o turno real da folha carregada,
    // evitando que o toggle global sobrescreva o turno correto ao salvar
    setTurnoAtivo(folha.turno || 'dia');
    setResponsavel(folha.responsavel || '');
    setObs(folha.obs || '');
    setRegistros(folha[CAMPO_REGISTROS[folha.tipo]] || []);
    setCelulasEditadas(folha.celulas_editadas || []);
    setModoEdicaoFinalizada(false);
    setHasChanges(false);
  };

  // Altera o turno da folha carregada (em andamento) imediatamente no banco,
  // garantindo que o toggle reflita o turno real que será salvo
  // Só "hora" e o identificador da linha são estrutura; qualquer outro valor
  // preenchido indica que a folha já recebeu lançamentos.
  const temLancamentos = (regs) =>
    (regs || []).some(r => Object.entries(r || {}).some(([k, v]) =>
      !['hora', 'n_prensa', 'data_registro'].includes(k) && String(v ?? '').trim() !== ''
    ));

  const handleTurnoChange = async (novoTurno) => {
    // Trocar o turno de uma folha já preenchida deixava os horários do turno
    // antigo gravados na folha do turno novo (folha "noite" com horas do dia).
    if (folhaAtual && folhaAtual.status !== 'finalizada' && folhaAtual.turno !== novoTurno && temLancamentos(registros)) {
      const confirmar = window.confirm(
        `Esta folha já tem lançamentos no turno ${folhaAtual.turno === 'noite' ? 'Noite' : 'Dia'}.\n\n` +
        `Trocar para ${novoTurno === 'noite' ? 'Noite' : 'Dia'}? Os horários já preenchidos continuam como estão.`
      );
      if (!confirmar) return;
    }
    setTurnoAtivo(novoTurno);
    if (folhaAtual && folhaAtual.status !== 'finalizada' && folhaAtual.turno !== novoTurno) {
      try {
        await base44.entities.FolhaQualidadeAcabamento.update(folhaAtual.id, { turno: novoTurno });
        setFolhaAtual({ ...folhaAtual, turno: novoTurno });
        queryClient.invalidateQueries({ queryKey: ['qualidade-acabamento'] });
      } catch (e) {
        toast.error('Erro ao alterar turno: ' + (e?.message || String(e)));
      }
    }
  };

  const novaFolhaMutation = useMutation({
    mutationFn: () => base44.entities.FolhaQualidadeAcabamento.create({
      data: hoje, tipo: tipoAtivo, turno: turnoAtivo, responsavel: '', obs: '', status: 'em_andamento'
    }),
    onSuccess: (nova) => {
      queryClient.invalidateQueries({ queryKey: ['qualidade-acabamento'] });
      carregarFolha(nova);
      toast.success('Nova folha criada!');
    }
  });

  const fecharMutation = useMutation({
    mutationFn: async ({ dataUrl, padrao } = {}) => {
      const folha = folhaAtualRef.current;
      if (!folha) throw new Error('Nenhuma folha selecionada.');
      if (!padrao && (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/png'))) {
        throw new Error('A assinatura do responsável é obrigatória para finalizar a folha.');
      }
      const dados = {
        responsavel: responsavelRef.current,
        obs: obsRef.current,
        [CAMPO_REGISTROS[folha.tipo]]: JSON.parse(JSON.stringify(registrosRef.current)),
        turno: folha.turno || 'dia',
      };
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
      // Uma única chamada salva a assinatura e confirma o status no servidor.
      const response = await base44.functions.invoke('finalizarFolhaAcabamento', {
        folhaId: folha.id,
        loginUsuarioId: user?.id,
        sessaoToken: user?.sessao_token,
        assinaturaDataUrl: padrao ? undefined : dataUrl,
        usarAssinaturaPadrao: !!padrao,
        dados,
      });
      const finalizada = response?.data?.folha;
      if (!response?.data?.success || finalizada?.id !== folha.id || finalizada?.status !== 'finalizada') {
        throw new Error(response?.data?.error || 'O servidor não confirmou a finalização. A folha permanece aberta.');
      }
      return { folhaId: folha.id, finalizada };
    },
    onSuccess: ({ folhaId, finalizada }) => {
      queryClient.setQueriesData({ queryKey: ['qualidade-acabamento'] }, anteriores =>
        Array.isArray(anteriores) ? anteriores.filter(f => f.id !== folhaId) : anteriores
      );
      queryClient.invalidateQueries({ queryKey: ['qualidade-acabamento'] });
      // Insere a folha no Arquivo Morto já carregado em vez de reler as
      // milhares de folhas finalizadas do banco.
      const arquivoAtual = queryClient.getQueryData(['qualidade-acabamento-arquivo']);
      if (Array.isArray(arquivoAtual) && finalizada) {
        queryClient.setQueryData(['qualidade-acabamento-arquivo'], anteriores =>
          Array.isArray(anteriores)
            ? [finalizada, ...anteriores.filter(f => f.id !== finalizada.id)]
            : anteriores
        );
      }
      folhaAtualRef.current = null;
      setFolhaAtual(prev => prev?.id === folhaId ? null : prev);
      setHasChanges(false);
      setAutoSaveStatus('idle');
      toast.success('Folha finalizada!');
      // Exporta o PDF para o Drive em segundo plano pelo mesmo caminho da
      // exportação em lote: o PDF é gerado no servidor e reenviado até 3x.
      (async () => {
        for (let tentativa = 1; tentativa <= 3; tentativa++) {
          try {
            const res = await base44.functions.invoke('exportarArquivoMortoDrive', {
              setor: 'acabamento',
              ids: [folhaId],
            });
            if (res?.data?.falhas?.length) throw new Error(res.data.falhas[0]?.erro || 'Falha no envio.');
            if (res?.data?.enviados !== 1) throw new Error(res?.data?.error || 'O Drive não confirmou o envio do PDF.');
            toast.success('PDF salvo no Google Drive!');
            return;
          } catch (e) {
            if (tentativa === 3) {
              console.error('Erro ao salvar PDF no Drive:', e);
              toast.error('Folha finalizada, mas o PDF não foi salvo no Drive: ' + (e?.response?.data?.error || e?.message || String(e)));
            } else {
              await new Promise(r => setTimeout(r, 5000));
            }
          }
        }
      })();
    },
  });

  // Salvamento automático (debounce de 1,5s) de tudo o que é preenchido na
  // folha: registros, responsável e observação.
  const agendarAutosave = () => {
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    if (savedStatusTimerRef.current) clearTimeout(savedStatusTimerRef.current);
    autosaveTimerRef.current = setTimeout(async () => {
      const folha = folhaAtualRef.current;
      if (!folha || folha.status === 'finalizada') return;
      setAutoSaveStatus('saving');
      try {
        await base44.entities.FolhaQualidadeAcabamento.update(folha.id, {
          responsavel: responsavelRef.current,
          obs: obsRef.current,
          [CAMPO_REGISTROS[folha.tipo]]: registrosRef.current,
        });
        setHasChanges(false);
        setAutoSaveStatus('saved');
        queryClient.invalidateQueries({ queryKey: ['qualidade-acabamento'] });
        // Limpa o indicador "salvo" após 3s
        savedStatusTimerRef.current = setTimeout(() => setAutoSaveStatus('idle'), 3000);
      } catch (e) {
        setAutoSaveStatus('error');
        // Mantém hasChanges true para o usuário poder salvar manualmente
      }
    }, 1500);
  };

  const handleChange = (newRegistros) => {
    setRegistros(newRegistros);
    setHasChanges(true);
    setAutoSaveStatus('idle');
    agendarAutosave();
  };

  const handleResponsavelChange = (valor) => {
    setResponsavel(valor);
    setHasChanges(true);
    setAutoSaveStatus('idle');
    agendarAutosave();
  };

  // OBS também entra no salvamento automático, como registros e responsável.
  const handleObsChange = (valor) => {
    setObs(valor);
    setHasChanges(true);
    setAutoSaveStatus('idle');
    agendarAutosave();
  };



  const isEncarregado = user?.tipo === 'encarregado_qualidade' || user?.tipo === 'encarregado_producao';

  const handleCelulaEditada = (chave) => {
    setCelulasEditadas(prev => prev.includes(chave) ? prev : [...prev, chave]);
    setHasChanges(true);
  };

  const salvarEdicaoEncarregado = async () => {
    if (!folhaAtual) return;
    setSalvandoEdicao(true);
    try {
      const campoRegistros = CAMPO_REGISTROS[folhaAtual.tipo];
      const novasEditadas = [...new Set([...(folhaAtual.celulas_editadas || []), ...celulasEditadas])];
      // Usa função backend (service role) — o RLS da entidade bloqueia update
      // para não-criadores/não-admin no Base44, impedindo o Encarregado de salvar
      // edições no Arquivo Morto.
      await base44.functions.invoke('salvarEdicaoFolhaAcabamento', {
        folhaId: folhaAtual.id,
        loginUsuarioId: user?.id,
        campoRegistros,
        registros,
        responsavel,
        obs,
        celulas_editadas: novasEditadas,
        editado_por: user?.nome_completo || user?.usuario || 'Encarregado',
      });
      setHasChanges(false);
      setModoEdicaoFinalizada(false);
      queryClient.invalidateQueries({ queryKey: ['qualidade-acabamento-arquivo'] });
      queryClient.invalidateQueries({ queryKey: ['qualidade-acabamento'] });
      toast.success('Edição salva com sucesso!');
    } catch (e) {
      toast.error('Erro ao salvar edição: ' + (e?.response?.data?.error || e?.message || String(e)));
    } finally {
      setSalvandoEdicao(false);
    }
  };

  const folhasVisiveis = folhas;

  // Fecha várias folhas abertas de uma vez. Cada folha é salva com a data
  // em que foi aberta (o campo data nunca é alterado na finalização).
  const fecharFolhasEmLote = async (lista, assinaturaDataUrl) => {
    if (!lista?.length || fechandoLote) return;
    if (typeof assinaturaDataUrl !== 'string' || !assinaturaDataUrl.startsWith('data:image/png')) {
      throw new Error('A assinatura do responsável é obrigatória para finalizar as folhas.');
    }
    setFechandoLote(true);
    const falhas = [];
    let fechadas = 0;
    try {
      for (const folha of lista) {
        const campo = CAMPO_REGISTROS[folha.tipo];
        const editadaAqui = folhaAtualRef.current?.id === folha.id;
        const dados = {
          responsavel: editadaAqui ? responsavelRef.current : (folha.responsavel || ''),
          obs: editadaAqui ? obsRef.current : (folha.obs || ''),
          [campo]: editadaAqui
            ? JSON.parse(JSON.stringify(registrosRef.current))
            : (folha[campo] || []),
          turno: folha.turno || 'dia',
        };
        try {
          const response = await base44.functions.invoke('finalizarFolhaAcabamento', {
            folhaId: folha.id,
            loginUsuarioId: user?.id,
            sessaoToken: user?.sessao_token,
            assinaturaDataUrl,
            dados,
          });
          const finalizada = response?.data?.folha;
          if (response?.data?.success && finalizada?.status === 'finalizada') {
            fechadas += 1;
          } else {
            falhas.push(`${labelDoTipo(folha.tipo)} ${folha.data ? format(new Date(folha.data + 'T12:00'), 'dd/MM') : ''}: ${response?.data?.error || 'não confirmado'}`);
          }
        } catch (e) {
          falhas.push(`${labelDoTipo(folha.tipo)}: ${e?.response?.data?.error || e?.message || String(e)}`);
        }
      }

      if (fechadas > 0) {
        const atualFechada = folhaAtualRef.current && lista.some(f => f.id === folhaAtualRef.current.id);
        if (atualFechada) {
          folhaAtualRef.current = null;
          setFolhaAtual(null);
          setRegistros([]);
          setHasChanges(false);
        }
        queryClient.invalidateQueries({ queryKey: ['qualidade-acabamento'] });
        queryClient.invalidateQueries({ queryKey: ['qualidade-acabamento-arquivo'] });
        toast.success(`${fechadas} folha(s) fechada(s) e salva(s) na data de abertura.`);
      }
      if (falhas.length > 0) {
        toast.error(`Não foi possível fechar ${falhas.length} folha(s). ${falhas[0]}`);
        if (fechadas === 0) throw new Error(falhas[0]);
      }
      setShowSelecionarSalvar(false);
    } finally {
      setFechandoLote(false);
    }
  };

  // Fechamento em lote também exige assinatura: uma assinatura é aplicada a
  // todas as folhas selecionadas.
  const solicitarAssinaturaLote = (lista) => {
    if (!lista?.length) return;
    setShowSelecionarSalvar(false);
    setAssinaturaLote(lista);
    setShowAssinatura(true);
  };

  const tipoInfo = TIPOS.find(t => t.key === tipoAtivo);
  const isFinalizada = folhaAtual?.status === 'finalizada';

  const labelDoTipo = (tipo) => TIPOS.find(t => t.key === tipo)?.label || 'Folha';

  // O relatório usa dados completos, com texto e tabelas nativos, sem fotografia da tela.
  const salvarPdfNoDrive = async (folha) => {
    if (!folha?.id) throw new Error('Nenhuma folha selecionada para exportar.');
    const gerado = await base44.functions.invoke('gerarPdfAcabamento', {
      folhaId: folha.id,
      dados: {
        responsavel: folha.responsavel || '',
        obs: folha.obs || '',
        registros: folha[CAMPO_REGISTROS[folha.tipo]] || [],
      },
    });
    const base64 = gerado?.data?.pdfBase64;
    if (!base64) throw new Error(gerado?.data?.error || 'O PDF não foi gerado. Nenhum arquivo foi enviado.');
    // Nome do arquivo e pasta são definidos pelo backend a partir da folha.
    const res = await base44.functions.invoke('salvarPdfNoDrive', {
      setor: 'acabamento',
      folhaId: folha.id,
      pdfBase64: base64,
      loginUsuarioId: user?.id,
      sessaoToken: user?.sessao_token,
    });
    if (!res?.data?.ok || !res?.data?.arquivo?.id) throw new Error(res?.data?.error || 'O armazenamento não confirmou o recebimento do PDF.');
    return res.data;
  };

  const handleSalvarNoDrive = async () => {
    if (salvandoDrive || !folhaAtual) return;
    setSalvandoDrive(true);
    try {
      const snapshot = {
        ...folhaAtual,
        responsavel,
        obs,
        [CAMPO_REGISTROS[folhaAtual.tipo]]: structuredClone(registros),
      };
      await salvarPdfNoDrive(snapshot);
      toast.success('PDF salvo no Google Drive!');
    } catch (e) {
      toast.error('Erro ao salvar no Drive: ' + (e?.response?.data?.error || e?.message || String(e)));
    } finally {
      setSalvandoDrive(false);
    }
  };
  

  // Reset folha when switching tipo
  const handleTipoChange = async (tipo) => {
    if (folhaAtual && hasChanges && folhaAtual.status !== 'finalizada') {
      const confirmar = window.confirm('Você tem alterações não salvas. Descartar e continuar?');
      if (!confirmar) return;
    }
    setTipoAtivo(tipo);
    setFolhaAtual(null);
    setRegistros([]);
    setModoEdicaoFinalizada(false);
    setHasChanges(false);
  };

  const renderForm = () => {
    const turno = folhaAtual?.turno || turnoAtivo;
    const editandoFinalizada = isFinalizada && (isAdmin || isEncarregado) && modoEdicaoFinalizada;
    const props = {
      registros,
      onChange: editandoFinalizada ? (regs) => { setRegistros(regs); setHasChanges(true); } : handleChange,
      readOnly: isFinalizada && !editandoFinalizada,
      turno,
      celulasEditadas,
      onCelulaEditada: editandoFinalizada ? handleCelulaEditada : undefined,
    };
    switch (tipoAtivo) {
      case 'esquadrejadeira': return <FolhaEsquadrejadeira {...props} />;
      case 'lixadeira': return <FolhaLixadeiraV2 {...props} />;
      case 'produto_acabado': return <FolhaProdutoAcabado {...props} dataFolha={folhaAtual?.data} />;
      case 'formao': return <FolhaFormaoV2 {...props} />;
      case 'prensa': return <FolhaPrensasV2 {...props} />;
      default: return null;
    }
  };

  return (
    <VerificarAcesso setor="acabamento">
      <div className="min-h-screen bg-background">
        {/* Header */}
        <div className="bg-card/90 backdrop-blur-sm border-b sticky top-0 z-10 print:hidden shadow-sm">
          <div className="px-4 py-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="flex items-center gap-3">
                <Link to={createPageUrl('Acabamento')}>
                  <Button variant="ghost" size="icon" className="h-8 w-8"><ArrowLeft className="w-4 h-4" /></Button>
                </Link>
                <div>
                  <h1 className="text-base font-bold text-foreground">Qualidade do Acabamento</h1>
                  <p className="text-xs text-muted-foreground">{format(new Date(), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {/* Seletor de turno */}
                <div className="flex rounded-lg overflow-hidden border border-slate-300 h-8">
                  <button
                    onClick={() => handleTurnoChange('dia')}
                    className={`px-3 text-xs font-semibold transition-all ${turnoAtivo === 'dia' ? 'bg-amber-400 text-amber-900' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
                  >
                    ☀️ Dia
                  </button>
                  <button
                    onClick={() => handleTurnoChange('noite')}
                    className={`px-3 text-xs font-semibold transition-all ${turnoAtivo === 'noite' ? 'bg-slate-700 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
                  >
                    🌙 Noite
                  </button>
                </div>
                <Button onClick={() => novaFolhaMutation.mutate()} disabled={novaFolhaMutation.isPending} className="h-8 text-xs bg-blue-600 hover:bg-blue-700">
                  {novaFolhaMutation.isPending ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Plus className="w-3 h-3 mr-1" />}
                  Nova Folha
                </Button>
                {folhaAtual && !isFinalizada && (
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium">
                  {autoSaveStatus === 'saving' && (
                    <span className="flex items-center gap-1.5 text-blue-700 bg-blue-50 border border-blue-200 px-2 py-1 rounded-lg">
                      <Loader2 className="w-3 h-3 animate-spin" /> Salvando...
                    </span>
                  )}
                  {autoSaveStatus === 'saved' && !hasChanges && (
                    <span className="flex items-center gap-1.5 text-green-700 bg-green-50 border border-green-200 px-2 py-1 rounded-lg">
                      <CheckCircle className="w-3 h-3" /> Salvo
                    </span>
                  )}
                  {autoSaveStatus === 'error' && (
                    <span className="flex items-center gap-1.5 text-red-700 bg-red-50 border border-red-300 px-2 py-1 rounded-lg">
                      ⚠️ Erro ao salvar — clique em Salvar
                    </span>
                  )}
                  {hasChanges && (
                    <span className="flex items-center gap-1.5 text-amber-700 bg-amber-50 border border-amber-300 px-2 py-1 rounded-lg animate-pulse">
                      ✏️ Não salvo
                    </span>
                  )}
                </div>
              )}
              {folhaAtual && !isFinalizada && (
                <>
                  <Button onClick={() => { setAssinaturaLote(null); setShowAssinatura(true); }} disabled={fecharMutation.isPending}
                    className="h-8 text-xs bg-green-600 hover:bg-green-700">
                    {fecharMutation.isPending ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Save className="w-3 h-3 mr-1" />}
                    Salvar
                  </Button>
                  <Button onClick={async () => {
                    const confirmacao = window.prompt('Para excluir esta folha permanentemente, digite EXCLUIR:');
                    if (confirmacao === 'EXCLUIR') {
                      await base44.entities.FolhaQualidadeAcabamento.delete(folhaAtual.id);
                      queryClient.invalidateQueries({ queryKey: ['qualidade-acabamento'] });
                      setFolhaAtual(null);
                      setRegistros([]);
                      toast.success('Folha excluída.');
                    } else if (confirmacao !== null) {
                      toast.error('Texto incorreto. Exclusão cancelada.');
                    }
                  }} variant="outline" className="h-8 text-xs border-red-300 text-red-700 hover:bg-red-50">
                    <Trash2 className="w-3 h-3 mr-1" /> Excluir Folha
                  </Button>
                </>
              )}
              {folhaAtual && isFinalizada && (isAdmin || isEncarregado) && !modoEdicaoFinalizada && (
                <Button onClick={() => setModoEdicaoFinalizada(true)}
                  className="h-8 text-xs bg-blue-600 hover:bg-blue-700">
                  <Pencil className="w-3 h-3 mr-1" /> Editar
                </Button>
              )}
              {folhaAtual && isFinalizada && (isAdmin || isEncarregado) && modoEdicaoFinalizada && (
                <Button onClick={salvarEdicaoEncarregado} disabled={salvandoEdicao}
                  className="h-8 text-xs bg-yellow-500 hover:bg-yellow-600 text-white">
                  {salvandoEdicao ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Save className="w-3 h-3 mr-1" />}
                  Salvar Edição
                </Button>
              )}
              {folhaAtual && isFinalizada && (isAdmin || isEncarregado) && modoEdicaoFinalizada && (
                <Button onClick={() => {
                    setModoEdicaoFinalizada(false);
                    setHasChanges(false);
                    if (folhaAtual) {
                      setResponsavel(folhaAtual.responsavel || '');
                      setObs(folhaAtual.obs || '');
                      setRegistros(folhaAtual[CAMPO_REGISTROS[folhaAtual.tipo]] || []);
                      setCelulasEditadas(folhaAtual.celulas_editadas || []);
                    }
                  }}
                  variant="outline" className="h-8 text-xs">
                  Cancelar
                </Button>
              )}
              {/* Exportação manual para o Drive: apenas admin e encarregados */}
              {user?.tipo !== 'usuario' && (
                <>
                  {folhaAtual && (
                    <Button onClick={handleSalvarNoDrive} disabled={salvandoDrive} variant="outline"
                      className="h-8 text-xs border-emerald-300 text-emerald-700 hover:bg-emerald-50">
                      {salvandoDrive ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Upload className="w-3 h-3 mr-1" />}
                      {salvandoDrive ? 'Enviando...' : 'Salvar no Drive'}
                    </Button>
                  )}
                  <Button onClick={() => setShowSelecionarSalvar(true)} variant="outline"
                    className="h-8 text-xs border-green-300 text-green-700 hover:bg-green-50">
                    <Save className="w-3 h-3 mr-1" /> Selecionar e Salvar
                  </Button>
                </>
              )}
              </div>
            </div>

            {/* Abas: Folhas / Arquivo Morto */}
            <div className="flex gap-2 mt-3">
              <button onClick={() => setAbaAtiva('folhas')}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  abaAtiva === 'folhas' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}>
                Folhas do Dia
              </button>
              {user?.tipo !== 'usuario' && (
                <button onClick={() => setAbaAtiva('arquivo')}
                  className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    abaAtiva === 'arquivo' ? 'bg-amber-700 text-white' : 'bg-amber-50 border border-amber-300 text-amber-700 hover:bg-amber-100'
                  }`}>
                  <Archive className="w-3 h-3" /> Arquivo Morto
                </button>
              )}
            </div>

            {/* Tabs tipos - só na aba folhas */}
            {abaAtiva === 'folhas' && (
            <div className="flex gap-1 mt-3 overflow-x-auto pb-1">
              {TIPOS.map(t => (
                <button key={t.key} onClick={() => handleTipoChange(t.key)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                    tipoAtivo === t.key
                      ? 'bg-slate-900 text-white shadow-md'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}>
                  <span className="font-bold text-[10px] opacity-70">{t.codigo}</span>
                  {t.label}
                  </button>
                  ))}
                  {isAdmin && tipoInfo && (
                  <BotaoExportarTipoDrive tipo={tipoAtivo} codigo={tipoInfo.codigo} label={tipoInfo.label} />
                  )}
                  </div>
                  )}

            {abaAtiva === 'folhas' && folhasVisiveis.length > 0 && (
              <div className="flex gap-1.5 mt-2 overflow-x-auto pb-1">
                {folhasVisiveis.map((f, i) => (
                  <button key={f.id} onClick={() => carregarFolha(f)}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs whitespace-nowrap transition-all border ${
                      folhaAtual?.id === f.id
                        ? 'bg-blue-600 text-white border-blue-600'
                        : f.status === 'finalizada'
                          ? 'bg-green-50 text-green-700 border-green-300'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-blue-200'
                    }`}>
                    {f.status === 'finalizada' ? <CheckCircle className="w-3 h-3" /> : <FileText className="w-3 h-3" />}
                    Folha {i + 1}
                    <span className={`text-[9px] font-bold px-1 py-0.5 rounded-full ${f.turno === 'noite' ? 'bg-slate-700 text-white' : 'bg-amber-400 text-amber-900'}`}>
                      {f.turno === 'noite' ? '🌙' : '☀️'}
                    </span>
                    {f.responsavel && <span className="opacity-70">· {f.responsavel}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-4 py-4">
          {/* ARQUIVO MORTO */}
          {abaAtiva === 'arquivo' && user?.tipo !== 'usuario' && (
            <ArquivoMortoQualidade
              arquivoMorto={arquivoMorto}
              isLoading={isLoadingArquivo}
              isAdmin={isAdmin}
              isEncarregado={isEncarregado}
              onVisualizar={(f) => {
                setAbaAtiva('folhas');
                handleTipoChange(f.tipo);
                setTimeout(() => carregarFolha(f), 100);
              }}
            />
          )}

          {/* FOLHAS DO DIA */}
          {abaAtiva === 'folhas' && (
          folhaAtual ? (
            <div id="qualidade-print" ref={printRef}>
              {/* Cabeçalho documento */}
              <div className="mb-4 border border-slate-300 rounded-lg p-3 bg-white">
                <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d5bf03adf_image.png"
                    alt="Brasnile" className="h-12 w-auto object-contain" />
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg font-bold text-slate-800 uppercase tracking-wide">
                        {getRqDoc(tipoInfo, folhaAtual).titulo}
                      </h2>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${folhaAtual?.turno === 'noite' ? 'bg-slate-700 text-white' : 'bg-amber-400 text-amber-900'}`}>
                        {folhaAtual?.turno === 'noite' ? '🌙 Noite' : '☀️ Dia'}
                      </span>
                      {folhaAtual?.editado_por && (
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-yellow-200 text-yellow-800 border border-yellow-400">
                          ✏️ Editado por: {folhaAtual.editado_por}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="text-right text-xs text-slate-600 border border-slate-300 rounded p-2 bg-slate-50">
                  <div className="font-bold text-sm">{tipoInfo?.codigo}</div>
                  <div>{getRqDoc(tipoInfo, folhaAtual).rev}</div>
                  <div>Data: {getRqDoc(tipoInfo, folhaAtual).data}</div>
                  <div>Aprovado: Tayrine</div>
                </div>
                </div>
                <AvisoVisualizacao folhaId={folhaAtual.id} />
              </div>

              {/* Tabelas de especificações — apenas Lixadeira (RQ-11) */}
              {tipoAtivo === 'lixadeira' && <TabelasEspecificacoesLixadeira />}

              {/* Data e Responsável */}
              <div className="flex items-center gap-6 mb-4 p-2 border border-slate-200 rounded-lg bg-slate-50/50">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-700">Data:</span>
                  <span className="text-sm text-slate-800 font-semibold">{format(new Date(folhaAtual.data + 'T12:00'), 'dd/MM/yyyy')}</span>
                </div>
                <div className="flex items-center gap-2 flex-1">
                  <span className="text-sm font-medium text-slate-700">Responsável:</span>
                  {isFinalizada && !modoEdicaoFinalizada ? (
                    <span className="text-sm text-slate-800">{responsavel}</span>
                  ) : (
                    <Input value={responsavel} onChange={e => handleResponsavelChange(e.target.value)}
                      className="h-7 text-sm max-w-xs" placeholder="Nome do responsável" />
                  )}
                </div>
                {isFinalizada && (
                  <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full border border-green-300">
                    ✓ Finalizada
                  </span>
                )}
              </div>

              {/* Formulário */}
              <div className="bg-white border border-slate-300 rounded-lg p-3 overflow-hidden">
                {renderForm()}
              </div>

              {/* OBS */}
              <div className="mt-4 border border-slate-300 rounded-lg p-3 bg-white">
                <div className="text-sm font-semibold text-slate-700 mb-1">OBS:</div>
                {isFinalizada && !modoEdicaoFinalizada ? (
                  <p className="text-sm text-slate-700 whitespace-pre-wrap min-h-[40px]">{obs}</p>
                ) : (
                  <textarea value={obs} onChange={e => handleObsChange(e.target.value)}
                    rows={3} className="w-full text-sm border border-slate-200 rounded p-2 resize-none focus:outline-none focus:ring-1 focus:ring-blue-400"
                    placeholder="Observações..." />
                )}
              </div>

              {/* Assinatura */}
              <div className="mt-6 text-center">
                {folhaAtual?.assinatura_registrada ? (
                  <div className="inline-block">
                    <AssinaturaFolha entidade="acabamento" registroId={folhaAtual.id} />
                    <div className="border-t-2 border-slate-400 pt-1 mt-1">
                      <p className="text-xs text-slate-500">Assinatura responsável do setor</p>
                    </div>
                  </div>
                ) : (
                  <div className="inline-block border-t-2 border-slate-400 pt-1 px-16">
                    <p className="text-xs text-slate-500">Assinatura responsável do setor</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-card border border-border rounded-lg p-10 text-center">
              <div className="w-14 h-14 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                <FileText className="w-7 h-7 text-blue-600" />
              </div>
              <h2 className="text-lg font-bold text-foreground mb-1">
                {tipoInfo?.codigo} — Relatório {tipoInfo?.label}
              </h2>
              <p className="text-sm text-muted-foreground mb-5">
                {folhasVisiveis.length === 0
                  ? 'Nenhuma folha para hoje. Crie uma nova.'
                  : `${folhasVisiveis.length} folha(s) hoje. Selecione uma acima ou crie nova.`}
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
      </div>

      <OfflineBanner isOnline={isOnline} isSyncing={isSyncing} pendingCount={pendingCount} onClearQueue={clearQueue} />

      {showAssinatura && (
        <AssinaturaModal
          onConfirmar={(assinaturaDataUrl) =>
            assinaturaLote
              ? fecharFolhasEmLote(assinaturaLote, assinaturaDataUrl)
              : fecharMutation.mutateAsync({ dataUrl: assinaturaDataUrl })
          }
          onUsarPadrao={
            !assinaturaLote && isAdmin && assinaturaPadraoCadastrada
              ? () => fecharMutation.mutateAsync({ padrao: true })
              : undefined
          }
          onCancelar={() => { setShowAssinatura(false); setAssinaturaLote(null); }}
          onConcluido={() => { setShowAssinatura(false); setAssinaturaLote(null); }}
        />
      )}

      <ModalSelecionarSalvar
        aberto={showSelecionarSalvar}
        onFechar={() => setShowSelecionarSalvar(false)}
        onSalvar={solicitarAssinaturaLote}
        salvando={fechandoLote}
      />

      <style>{`
        @keyframes fadeInOut {
          0%   { opacity: 0; transform: translateX(-50%) translateY(-20px); }
          15%  { opacity: 1; transform: translateX(-50%) translateY(0); }
          75%  { opacity: 1; transform: translateX(-50%) translateY(0); }
          100% { opacity: 0; transform: translateX(-50%) translateY(-20px); }
        }
        @media print {
          @page { size: A4 portrait; margin: 10mm; }
          .print\\:hidden, header, nav, aside, .sticky { display: none !important; }
          body { background: white !important; }
          table { font-size: 8px !important; }
          th, td { padding: 1px 2px !important; font-size: 8px !important; }
          input { border: none !important; background: transparent !important; font-size: 8px !important; height: 14px !important; }
        }
      `}</style>
    </VerificarAcesso>
  );
}