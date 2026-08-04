import React, { useState, useRef, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
// useMutation still used for finalizarMutation
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Save, Plus, Archive, Loader2, FileText, ArrowLeft, Trash2, Printer, ChevronRight, Users, Wind, Clock, Layers } from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import VerificarAcesso from '@/components/VerificarAcesso';
import TabelaItensSecador from '@/components/secador/TabelaItensSecador';
import ArquivoMortoSecador from '@/components/secador/ArquivoMortoSecador';
import EtiquetaSecador from '@/components/secador/EtiquetaSecador';
import SeletorTurnoSecador, { turnoPorHora } from '@/components/secador/SeletorTurnoSecador';

const SECADORES = ['INDUMEC', 'OMECO 01', 'OMECO 02', 'FEZER'];
const EQUIPES = [
  { letra: 'A', label: 'Turno A', sub: '00:00 - 06:00' },
  { letra: 'B', label: 'Turno B', sub: '06:00 - 12:00' },
  { letra: 'C', label: 'Turno C', sub: '12:00 - 18:00' },
  { letra: 'D', label: 'Turno D', sub: '18:00 - 00:00' },
  { letra: 'E', label: 'Turno E', sub: 'Folgas' },
];

const hoje = new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })
  .split('/').reverse().join('-');

export default function Secador() {
  const usuarioLogado = JSON.parse(localStorage.getItem('usuarioLogado') || '{}');
  const isAdmin = usuarioLogado?.tipo === 'admin';
  const isEncarregado = usuarioLogado?.tipo === 'encarregado_producao' || usuarioLogado?.tipo === 'encarregado_qualidade';

  // Fluxo de navegação: 'confirmar_turno' | 'escolher_secador' | 'equipes' | 'folha' | 'arquivo'
  const secadorVinculado = usuarioLogado?.secador_vinculado;
  const telaInicial = secadorVinculado ? 'confirmar_turno' : 'escolher_secador';
  const [tela, setTela] = useState(telaInicial);
  const [secadorAtivo, setSecadorAtivo] = useState(secadorVinculado || null);
  const [equipeAtiva, setEquipeAtiva] = useState(null);
  const [turnoConfirmado, setTurnoConfirmado] = useState(null);

  // Re-detecta turno nos horários-limite (00, 06, 12, 18) e volta p/ tela de confirmação
  useEffect(() => {
    if (!secadorVinculado) return;
    const checar = () => {
      const turnoAtual = turnoPorHora();
      if (turnoConfirmado && turnoAtual !== turnoConfirmado) {
        setTurnoConfirmado(null);
        setEquipeAtiva(null);
        setTela('confirmar_turno');
      }
    };
    checar();
    const t = setInterval(checar, 30000);
    return () => clearInterval(t);
  }, [secadorVinculado, turnoConfirmado]);

  const [folhaAtual, setFolhaAtual] = useState(null);
  const [itens, setItens] = useState([]);
  const [operador, setOperador] = useState('');
  const [obs, setObs] = useState('');
  const [hasChanges, setHasChanges] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [itemParaImprimir, setItemParaImprimir] = useState(null);
  // turno: 1, 2, 3, 4
  const [turno, setTurno] = useState(1);
  const [horaInicio, setHoraInicio] = useState('');
  const [horaFim, setHoraFim] = useState('');
  const [dataFolha, setDataFolha] = useState(hoje);

  const autosaveRef = useRef(null);
  const itensRef = useRef(itens);
  const operadorRef = useRef(operador);
  const obsRef = useRef(obs);
  const folhaRef = useRef(folhaAtual);

  useEffect(() => { itensRef.current = itens; }, [itens]);
  useEffect(() => { operadorRef.current = operador; }, [operador]);
  useEffect(() => { obsRef.current = obs; }, [obs]);
  useEffect(() => { folhaRef.current = folhaAtual; }, [folhaAtual]);

  const queryClient = useQueryClient();

  const { data: arquivo = [] } = useQuery({
    queryKey: ['secador-arquivo'],
    queryFn: () => base44.entities.FolhaSecador.filter({ status: 'finalizada' }, '-created_date', 300),
    enabled: tela === 'arquivo',
    refetchInterval: 15000,
  });

  // Atualização em tempo real via subscription
  useEffect(() => {
    const unsubscribe = base44.entities.FolhaSecador.subscribe(() => {
      queryClient.invalidateQueries({ queryKey: ['secador-arquivo'] });
      queryClient.invalidateQueries({ queryKey: ['secador-folhas'] });
    });
    return () => unsubscribe();
  }, [queryClient]);

  const carregarFolha = (folha) => {
    setFolhaAtual(folha);
    setItens(folha.itens || []);
    setOperador(folha.operador || '');
    setObs(folha.obs || '');
    setHasChanges(false);
    setTurno(folha.turno || 1);
    setHoraInicio(folha.hora_inicio || '');
    setHoraFim(folha.hora_fim || '');
    setDataFolha(folha.data || hoje);
  };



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
      await base44.entities.FolhaSecador.update(folhaAtual.id, {
        itens, operador, obs,
        equipe: equipeAtiva,
        turno, hora_inicio: horaInicio, hora_fim: horaFim, data: dataFolha,
      });
      setHasChanges(false);
      queryClient.invalidateQueries(['secador-folhas']);
      toast.success('Salvo com sucesso!');
    } catch (e) {
      toast.error('Erro ao salvar: ' + e.message);
    } finally { setSalvando(false); }
  };

  const finalizarMutation = useMutation({
    mutationFn: () => base44.entities.FolhaSecador.update(folhaAtual.id, {
      itens, operador, obs, equipe: equipeAtiva, status: 'finalizada',
      turno, hora_inicio: horaInicio, hora_fim: horaFim, data: dataFolha,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries(['secador-folhas']);
      setFolhaAtual(null);
      setItens([]);
      setTela(secadorVinculado ? 'confirmar_turno' : 'equipes');
      toast.success('Folha finalizada!');
    },
  });

  const excluirFolha = async () => {
    if (!window.confirm('Excluir esta folha?')) return;
    await base44.entities.FolhaSecador.delete(folhaAtual.id);
    queryClient.invalidateQueries(['secador-folhas']);
    setFolhaAtual(null);
    setItens([]);
    setTela(secadorVinculado ? 'confirmar_turno' : 'equipes');
  };

  const isFinalizada = folhaAtual?.status === 'finalizada';
  const totalM3 = itens.reduce((acc, it) => acc + (Number(it.m3) || 0), 0);

  const META_M3 = { 'INDUMEC': 30, 'OMECO 01': 45, 'OMECO 02': 45, 'FEZER': null };
  const meta = META_M3[secadorAtivo] ?? null;
  const progresso = meta ? Math.min((totalM3 / meta) * 100, 100) : 0;
  const atingiu = meta && totalM3 >= meta;

  // ── TELA: Confirmação automática de turno (usuário vinculado a um secador) ──
  if (tela === 'confirmar_turno') {
    return (
      <VerificarAcesso setor="secador">
        <SeletorTurnoSecador
          secadorNome={secadorAtivo}
          onConfirmar={async (letra) => {
            setEquipeAtiva(letra);
            setTurnoConfirmado(letra);
            setFolhaAtual(null);
            setItens([]);
            setTela('folha');
            try {
              const nova = await base44.entities.FolhaSecador.create({
                data: hoje,
                secador: secadorAtivo,
                equipe: letra,
                operador: usuarioLogado?.nome_completo || '',
                obs: '',
                status: 'em_andamento',
                itens: [],
                turno: 1,
              });
              carregarFolha(nova);
              queryClient.invalidateQueries(['secador-folhas']);
            } catch (err) {
              toast.error('Erro ao criar folha');
            }
          }}
        />
      </VerificarAcesso>
    );
  }

  // ── TELA 1: Selecione o Secador (admin/encarregado sem vínculo) ──
  if (tela === 'escolher_secador') {
    const itensLista = [
      ...SECADORES.map(s => ({ key: s, label: s, icon: <Wind className="w-5 h-5 text-white" />, onClick: () => { setSecadorAtivo(s); setTela('equipes'); }, style: 'bg-white/20 hover:bg-white/30' })),
      ...(isAdmin || isEncarregado ? [{ key: 'arquivo', label: 'ARQUIVO MORTO', icon: <Archive className="w-5 h-5 text-white" />, onClick: () => setTela('arquivo'), style: 'bg-slate-700/80 hover:bg-slate-700' }] : []),
    ];
    return (
      <VerificarAcesso setor="secador">
        <div className="min-h-screen flex flex-col items-center" style={{ background: '#1a56db' }}>
          <div className="w-full max-w-md px-4 py-8">
            <motion.h1
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-white text-xl font-bold text-center mb-6"
            >
              Brasnile Industrial LTDA
            </motion.h1>
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="bg-white/10 backdrop-blur-sm rounded-2xl p-5"
            >
              <button
                onClick={() => window.history.back()}
                className="flex items-center gap-1 text-white/80 text-sm mb-4 hover:text-white transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> Voltar
              </button>
              <h2 className="text-white text-center font-semibold text-lg mb-4">Selecione o Secador</h2>
              <div className="space-y-3">
                {itensLista.map((item, i) => (
                  <motion.button
                    key={item.key}
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.07, duration: 0.3, ease: 'easeOut' }}
                    whileTap={{ scale: 0.97 }}
                    onClick={item.onClick}
                    className={`w-full flex items-center justify-between px-4 py-4 rounded-xl text-white font-semibold transition-all ${item.style}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center">
                        {item.icon}
                      </div>
                      <span className="tracking-wide">{item.label}</span>
                    </div>
                    <ChevronRight className="w-5 h-5 text-white/70" />
                  </motion.button>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </VerificarAcesso>
    );
  }

  // ── TELA 2: Selecione a Equipe ──
  if (tela === 'equipes') {
    return (
      <VerificarAcesso setor="secador">
        <div className="min-h-screen flex flex-col items-center" style={{ background: '#1a56db' }}>
          <div className="w-full max-w-md px-4 py-8">
            <motion.h1
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-white text-xl font-bold text-center mb-6"
            >
              Brasnile Industrial LTDA
            </motion.h1>
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="bg-white/10 backdrop-blur-sm rounded-2xl p-5"
            >
              <button
                onClick={() => setTela('escolher_secador')}
                className="flex items-center gap-1 text-white/80 text-sm mb-4 hover:text-white transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> Voltar
              </button>
              <div className="text-center mb-4">
                <span className="text-white/70 text-sm">Secador: </span>
                <span className="text-white font-bold text-sm">{secadorAtivo}</span>
              </div>
              <h2 className="text-white text-center font-semibold text-lg mb-4">Selecione a Equipe</h2>
              <div className="space-y-3">
                {EQUIPES.map((e, i) => (
                  <motion.button
                    key={e.letra}
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.07, duration: 0.3, ease: 'easeOut' }}
                    whileTap={{ scale: 0.97 }}
                    onClick={async () => {
                      setEquipeAtiva(e.letra);
                      setFolhaAtual(null);
                      setItens([]);
                      setTela('folha');
                      try {
                        const nova = await base44.entities.FolhaSecador.create({
                          data: hoje,
                          secador: secadorAtivo,
                          equipe: e.letra,
                          operador: '',
                          obs: '',
                          status: 'em_andamento',
                          itens: [],
                          turno: 1,
                        });
                        carregarFolha(nova);
                        queryClient.invalidateQueries(['secador-folhas']);
                        toast.success('Nova folha criada!');
                      } catch (err) {
                        toast.error('Erro ao criar folha');
                      }
                    }}
                    className="w-full flex items-center justify-between px-4 py-4 rounded-xl bg-white/20 hover:bg-white/30 text-white font-semibold transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center">
                        <Users className="w-5 h-5 text-white" />
                      </div>
                      <div className="text-left">
                        <div className="tracking-wide font-bold">{e.label}</div>
                        <div className={`text-xs font-normal mt-0.5 ${e.letra === 'E' ? 'text-yellow-300' : 'text-white/70'}`}>{e.sub}</div>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-white/70" />
                  </motion.button>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </VerificarAcesso>
    );
  }

  // ── TELA: Arquivo Morto ──
  if (tela === 'arquivo') {
    return (
      <VerificarAcesso setor="secador">
        <div className="min-h-screen bg-background">
          <div className="bg-card/90 backdrop-blur-sm border-b sticky top-0 z-10 shadow-sm">
            <div className="px-4 py-3 flex items-center gap-3">
              <button onClick={() => setTela(secadorVinculado ? 'confirmar_turno' : 'escolher_secador')} className="p-1.5 hover:bg-accent rounded-lg">
                <ArrowLeft className="w-4 h-4" />
              </button>
              <h1 className="text-base font-bold text-foreground">Arquivo Morto — Secador</h1>
            </div>
          </div>
          <div className="px-4 py-4">
            <ArquivoMortoSecador
              arquivo={arquivo}
              isAdmin={isAdmin}
              onVisualizar={(f) => {
                setSecadorAtivo(f.secador);
                setEquipeAtiva(f.equipe);
                carregarFolha(f);
                setTela('folha');
              }}
            />
          </div>
        </div>
      </VerificarAcesso>
    );
  }

  // ── TELA 3: Formulário de Produção ──
  return (
    <VerificarAcesso setor="secador">
      <div className="min-h-screen bg-background">
        {/* Header verde como na print */}
        <div className="print:hidden sticky top-0 z-10 shadow-md" style={{ background: 'linear-gradient(135deg, #1e7e34 0%, #15803d 100%)' }}>
          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <button
              onClick={() => setTela(secadorVinculado ? 'confirmar_turno' : 'equipes')}
              className="flex items-center gap-1.5 text-white/90 hover:text-white text-sm font-medium transition-colors px-3 py-1.5 rounded-lg hover:bg-white/10"
            >
              <ArrowLeft className="w-4 h-4" /> Voltar
            </button>
            <div className="text-center flex-1">
              <div className="text-white font-bold text-base tracking-widest">PRODUÇÃO DO SECADOR</div>
              <div className="text-white/70 text-[11px] mt-0.5">RP-21 | Rev. 01</div>
            </div>
            <div className="bg-white rounded-lg px-2 py-1 shadow-sm">
              <img
                src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d5bf03adf_image.png"
                alt="Brasnile"
                className="h-8 w-auto object-contain"
              />
            </div>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="px-3 py-4 max-w-5xl mx-auto"
        >
          {folhaAtual ? (
            <div id="secador-print" className="space-y-4">
              {/* Card de Dados da Produção */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-800 text-white flex items-center gap-2">
                  <Layers className="w-4 h-4" />
                  <span className="font-semibold text-sm tracking-wide">DADOS DA PRODUÇÃO</span>
                </div>
                <div className="p-4 space-y-4">
                  {/* Linha 1 */}
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    <div className="rounded-xl px-3 py-2 border border-blue-200 bg-blue-50/60">
                      <div className="text-[11px] text-blue-600 font-semibold uppercase tracking-wide mb-0.5">Secador</div>
                      <div className="text-blue-700 font-bold text-sm">{secadorAtivo}</div>
                    </div>
                    <div className="rounded-xl px-3 py-2 border border-green-200 bg-green-50/60">
                      <div className="text-[11px] text-green-700 font-semibold uppercase tracking-wide mb-0.5">Turno</div>
                      <div className="text-green-700 font-bold text-sm">TURNO {equipeAtiva}</div>
                    </div>
                    <div className="rounded-xl px-3 py-2 border border-slate-200 bg-slate-50/60">
                      <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wide mb-0.5">Data</div>
                      <input
                        type="date"
                        value={dataFolha}
                        onChange={e => { setDataFolha(e.target.value); setHasChanges(true); }}
                        disabled={isFinalizada}
                        className="text-sm font-medium text-slate-800 bg-transparent border-0 p-0 w-full focus:outline-none"
                      />
                    </div>
                    <div className="rounded-xl px-3 py-2 border border-slate-200 bg-slate-50/60">
                      <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wide mb-1">Nº Turno</div>
                      <div className="flex gap-1.5">
                        {[1, 2, 3, 4].map(t => (
                          <button
                            key={t}
                            onClick={() => { if (!isFinalizada) { setTurno(t); setHasChanges(true); } }}
                            className={`w-7 h-7 rounded-lg text-xs font-bold transition-all ${turno === t ? 'bg-slate-800 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  {/* Linha 2 */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="rounded-xl px-3 py-2 border border-slate-200 bg-slate-50/60">
                      <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wide mb-1">Horário de Trabalho</div>
                      <div className="flex items-center gap-2">
                        <input
                          type="time"
                          value={horaInicio}
                          onChange={e => { setHoraInicio(e.target.value); setHasChanges(true); }}
                          disabled={isFinalizada}
                          className="text-sm border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-400/40 font-medium"
                        />
                        <span className="text-slate-400 text-xs font-medium">até</span>
                        <input
                          type="time"
                          value={horaFim}
                          onChange={e => { setHoraFim(e.target.value); setHasChanges(true); }}
                          disabled={isFinalizada}
                          className="text-sm border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-400/40 font-medium"
                        />
                      </div>
                    </div>
                    <div className="rounded-xl px-3 py-2 border border-slate-200 bg-slate-50/60">
                      <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wide mb-1">Nome do Operador</div>
                      {isFinalizada ? (
                        <span className="text-sm text-slate-800 font-medium">{operador || '—'}</span>
                      ) : (
                        <input
                          value={operador}
                          onChange={e => { setOperador(e.target.value); setHasChanges(true); }}
                          className="w-full text-sm border-0 bg-transparent p-0 focus:outline-none placeholder:text-slate-400 font-medium"
                          placeholder="Digite o nome do operador"
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Tabela de Itens */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-100 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-slate-500" />
                  <span className="font-semibold text-sm text-slate-700">Itens de Produção</span>
                  <span className="ml-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-bold">{itens.length}</span>
                </div>
                <div className="p-3">
                  <TabelaItensSecador
                    itens={itens}
                    onChange={isFinalizada ? () => {} : handleChangeItens}
                    readOnly={isFinalizada && !isAdmin && !isEncarregado}
                    onImprimirItem={(item) => setItemParaImprimir(item)}
                    folha={folhaAtual}
                  />
                </div>
              </div>

              {/* Total M³ / Progresso */}
              <div className="rounded-2xl shadow-sm overflow-hidden" style={{ background: 'linear-gradient(135deg, #1a56db 0%, #1e40af 100%)' }}>
                <div className="px-5 py-4">
                  <div className="flex items-end justify-between mb-2">
                    <div className="flex items-center gap-2 text-white/90">
                      <FileText className="w-5 h-5" />
                      <span className="font-semibold text-sm tracking-wide">Total da Produção</span>
                    </div>
                    <div className="text-right">
                      <span className="text-white font-bold text-3xl tabular-nums leading-none">{totalM3.toFixed(3)}</span>
                      {meta && <span className="text-white/60 text-sm ml-1">/ {meta} M³</span>}
                      <span className="text-white/60 text-sm ml-1">M³</span>
                    </div>
                  </div>
                  {meta ? (
                    <div>
                      <div className="w-full bg-white/20 rounded-full h-3 overflow-hidden">
                        <div
                          className={`h-3 rounded-full transition-all duration-500 ${atingiu ? 'bg-green-400' : 'bg-yellow-300'}`}
                          style={{ width: `${progresso}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-white/80 text-xs mt-1.5 font-medium">
                        <span>{atingiu ? '✅ Meta atingida!' : `Faltam ${(meta - totalM3).toFixed(3)} M³`}</span>
                        <span>{progresso.toFixed(1)}%</span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-white/60 text-xs mt-1">Sem meta definida para este secador</p>
                  )}
                </div>
              </div>

              {/* Botões de ação */}
              {!isFinalizada && (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={salvar}
                    disabled={salvando}
                    className="flex items-center justify-center gap-2 py-3.5 rounded-xl border-2 border-slate-300 bg-white text-slate-700 font-semibold text-sm hover:bg-slate-50 hover:border-slate-400 transition-all"
                  >
                    {salvando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Salvar
                  </button>
                  <button
                    onClick={() => { if (window.confirm('Fechar esta produção?')) finalizarMutation.mutate(); }}
                    disabled={finalizarMutation.isPending}
                    className="flex items-center justify-center gap-2 py-3.5 rounded-xl text-white font-semibold text-sm shadow-sm hover:brightness-105 transition-all"
                    style={{ background: 'linear-gradient(135deg, #1e7e34, #15803d)' }}
                  >
                    {finalizarMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Archive className="w-4 h-4" />}
                    Fechar Produção
                  </button>
                </div>
              )}

              {/* Ações secundárias */}
              <div className="flex gap-2 flex-wrap items-center">
                {!isFinalizada && (
                  <button onClick={excluirFolha}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-200 bg-white text-red-600 text-xs font-semibold hover:bg-red-50 transition-all">
                    <Trash2 className="w-3.5 h-3.5" /> Excluir Folha
                  </button>
                )}
                <button onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-semibold hover:bg-slate-50 transition-all">
                  <Printer className="w-3.5 h-3.5" /> Imprimir
                </button>
                {hasChanges && !isFinalizada && (
                  <span className="flex items-center gap-1 px-3 py-2 bg-red-100 border border-red-200 text-red-700 text-xs rounded-xl animate-pulse font-bold">
                    ⚠️ Não salvo!
                  </span>
                )}
              </div>
            </div>
          ) : (
            /* Loading / criando folha */
            <div className="flex flex-col items-center justify-center py-24">
              <Loader2 className="w-9 h-9 animate-spin text-blue-600 mb-3" />
              <p className="text-sm text-muted-foreground">Criando folha de produção...</p>
            </div>
          )}
        </motion.div>

        {/* Etiqueta de impressão */}
        {itemParaImprimir && (
          <EtiquetaSecador
            item={itemParaImprimir}
            folha={{ ...folhaAtual, operador }}
            onClose={() => setItemParaImprimir(null)}
          />
        )}

        {/* Botão de preview de turno — só admin */}
        {isAdmin && (
          <button
            onClick={() => {
              if (!secadorAtivo) setSecadorAtivo(SECADORES[0]);
              setTurnoConfirmado(null);
              setEquipeAtiva(null);
              setTela('confirmar_turno');
            }}
            title="Pré-visualizar tela de turno"
            className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-full bg-slate-900 text-white text-xs font-semibold shadow-lg hover:bg-slate-800 transition-all"
          >
            <Clock className="w-4 h-4" /> Preview Turno
          </button>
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