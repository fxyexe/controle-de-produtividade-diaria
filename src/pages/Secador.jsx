import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Archive, ChevronRight, Wind, Users, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import VerificarAcesso from '@/components/VerificarAcesso';
import ArquivoMortoSecador from '@/components/secador/ArquivoMortoSecador';
import SeletorTurnoSecador, { turnoPorHora } from '@/components/secador/SeletorTurnoSecador';
import PainelControleProducao from '@/components/secador/PainelControleProducao';
import FolhaProducaoSecador from '@/components/secador/FolhaProducaoSecador';
import { secadorPorUsuario } from '@/components/secador/secadorUsuario';

const SECADORES = ['INDUMEC', 'OMECO 01', 'OMECO 02', 'FEZER'];
const EQUIPES = [
  { letra: 'A', label: 'Turno A', sub: '00:00 - 06:00' },
  { letra: 'B', label: 'Turno B', sub: '06:00 - 12:00' },
  { letra: 'C', label: 'Turno C', sub: '12:00 - 18:00' },
  { letra: 'D', label: 'Turno D', sub: '18:00 - 00:00' },
  { letra: 'E', label: 'Turno E', sub: 'Folgas' },
];

export default function Secador() {
  const usuarioLogado = JSON.parse(localStorage.getItem('usuarioLogado') || '{}');
  const isAdmin = usuarioLogado?.tipo === 'admin';
  const isEncarregado = usuarioLogado?.tipo === 'encarregado_producao' || usuarioLogado?.tipo === 'encarregado_qualidade';

  // Fluxo de navegação: 'confirmar_turno' | 'escolher_secador' | 'equipes' | 'painel' | 'arquivo'
  // Vínculo pelo secador do cadastro ou, na falta dele, pelo próprio nome de
  // usuário (OMECO01/OMECO02/INDUMEC/FEZER) — o secador já vem selecionado.
  const secadorVinculado = secadorPorUsuario(usuarioLogado?.secador_vinculado) || secadorPorUsuario(usuarioLogado?.usuario);
  const telaInicial = secadorVinculado ? 'confirmar_turno' : 'escolher_secador';
  const [tela, setTela] = useState(telaInicial);
  const [secadorAtivo, setSecadorAtivo] = useState(secadorVinculado || null);
  const [equipeAtiva, setEquipeAtiva] = useState(null);
  const [turnoConfirmado, setTurnoConfirmado] = useState(null);
  const folhaRef = useRef(null);

  // Trocou de equipe / saiu da folha: fecha a produção anterior automaticamente.
  const fecharProducaoAtual = () => {
    folhaRef.current?.fecharProducao?.('troca_equipe');
  };

  // Re-detecta turno nos horários-limite (00, 06, 12, 18) e volta p/ tela de confirmação
  useEffect(() => {
    if (!secadorVinculado) return;
    const checar = () => {
      const turnoAtual = turnoPorHora();
      if (turnoConfirmado && turnoAtual !== turnoConfirmado) {
        fecharProducaoAtual();
        setTurnoConfirmado(null);
        setEquipeAtiva(null);
        setTela('confirmar_turno');
      }
    };
    checar();
    const t = setInterval(checar, 30000);
    return () => clearInterval(t);
  }, [secadorVinculado, turnoConfirmado]);

  const { data: arquivo = [] } = useQuery({
    queryKey: ['secador-arquivo'],
    queryFn: () => base44.entities.FolhaSecador.filter({ status: 'finalizada' }, '-created_date', 300),
    enabled: tela === 'arquivo',
    refetchInterval: 15000,
  });

  // ── TELA: Confirmação automática de turno (usuário vinculado a um secador) ──
  if (tela === 'confirmar_turno') {
    return (
      <VerificarAcesso setor="secador">
        <SeletorTurnoSecador
          secadorNome={secadorAtivo}
          onConfirmar={(letra) => {
            setEquipeAtiva(letra);
            setTurnoConfirmado(letra);
            setTela('painel');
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

  // ── TELA 2: Selecione o Turno ──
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
              <h2 className="text-white text-center font-semibold text-lg mb-4">Selecione o Turno</h2>
              <div className="space-y-3">
                {EQUIPES.map((e, i) => (
                  <motion.button
                    key={e.letra}
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.07, duration: 0.3, ease: 'easeOut' }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      setEquipeAtiva(e.letra);
                      setTela('painel');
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

  // ── TELA: Arquivo Morto (histórico de folhas finalizadas) ──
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
            />
          </div>
        </div>
      </VerificarAcesso>
    );
  }

  // ── TELA: Painel de Controle de Produção por Produto ──
  return (
    <VerificarAcesso setor="secador">
      <div className="min-h-screen bg-slate-50">
        <div className="sticky top-0 z-10 shadow-md" style={{ background: 'linear-gradient(135deg, #1e7e34 0%, #15803d 100%)' }}>
          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <button
              onClick={() => {
                fecharProducaoAtual();
                setTela(secadorVinculado ? 'confirmar_turno' : 'equipes');
              }}
              className="flex items-center gap-1.5 text-white/90 hover:text-white text-sm font-medium transition-colors px-3 py-1.5 rounded-lg hover:bg-white/10"
            >
              <ArrowLeft className="w-4 h-4" /> Voltar
            </button>
            <div className="text-center flex-1">
              <div className="text-white font-bold text-base tracking-widest">CONTROLE DE PRODUÇÃO</div>
              <div className="text-white/70 text-[11px] mt-0.5">Secador — Produção por produto</div>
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

        {secadorVinculado && (
          <div className="flex items-center justify-center gap-2 px-3 py-2 bg-emerald-600 text-white text-sm font-semibold shadow-sm">
            <Wind className="w-4 h-4" />
            Você está no {secadorVinculado} — todos os lançamentos vão para este secador
          </div>
        )}

        <PainelControleProducao
          secador={secadorAtivo}
          turno={equipeAtiva}
          onLancarEtiqueta={isAdmin ? (dados) => folhaRef.current?.lancarEtiqueta?.(dados) : undefined}
        />

        <div className="px-3 pb-24 max-w-[1700px] mx-auto">
          <FolhaProducaoSecador
            ref={folhaRef}
            secador={secadorAtivo || ''}
            equipe={equipeAtiva || ''}
            operador={usuarioLogado?.nome_completo || ''}
            isAdmin={isAdmin}
          />
        </div>

        {/* Botão de preview de turno — só admin */}
        {isAdmin && (
          <button
            onClick={() => {
              fecharProducaoAtual();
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
    </VerificarAcesso>
  );
}