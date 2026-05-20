import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Bell, Megaphone, CheckCircle, AlertTriangle, Info, Zap } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const TIPO_CONFIG = {
  info:        { bg: 'from-blue-600 to-blue-700',    border: 'border-blue-400',    icon: <Info className="w-5 h-5" />,         label: 'Informação' },
  sucesso:     { bg: 'from-green-600 to-green-700',   border: 'border-green-400',   icon: <CheckCircle className="w-5 h-5" />,  label: 'Sucesso' },
  alerta:      { bg: 'from-amber-500 to-orange-600',  border: 'border-amber-400',   icon: <AlertTriangle className="w-5 h-5" />, label: 'Alerta' },
  atualizacao: { bg: 'from-purple-600 to-indigo-700', border: 'border-purple-400',  icon: <Zap className="w-5 h-5" />,          label: 'Atualização' },
};

// Componente de nuvem SVG decorativa
function Nuvem({ className }) {
  return (
    <svg viewBox="0 0 200 80" className={className} fill="currentColor">
      <ellipse cx="100" cy="55" rx="90" ry="25" />
      <circle cx="60" cy="45" r="22" />
      <circle cx="100" cy="38" r="28" />
      <circle cx="140" cy="45" r="20" />
    </svg>
  );
}

export default function NotificacaoFlutuante() {
  const [notificacoes, setNotificacoes] = useState([]);
  const [vistas, setVistas] = useState(() => {
    const saved = localStorage.getItem('notif_vistas');
    return saved ? JSON.parse(saved) : [];
  });
  const ultimoIdRef = useRef(null);

  useEffect(() => {
    // Carrega notificações ativas ao montar
    const carregar = async () => {
      const todas = await base44.entities.Notificacao.filter({ ativa: true }, '-created_date', 10);
      // Mostra apenas as não vistas (nunca vistas por este usuário neste navegador)
      const novas = todas.filter(n => !vistas.includes(n.id));
      if (novas.length > 0) {
        setNotificacoes(novas);
      }
    };
    carregar();

    // Subscription em tempo real
    const unsubscribe = base44.entities.Notificacao.subscribe((event) => {
      const notifId = event.id || event.data?.id;
      const notifData = event.data;

      if (event.type === 'create' && notifData?.ativa) {
        // Verifica se já foi vista nesta sessão
        setVistas(vistasSalvas => {
          if (vistasSalvas.includes(notifId)) return vistasSalvas;
          setNotificacoes(prev => {
            if (prev.find(n => n.id === notifId)) return prev;
            return [notifData, ...prev];
          });
          return vistasSalvas;
        });
      } else if (event.type === 'update') {
        if (!notifData?.ativa) {
          setNotificacoes(prev => prev.filter(n => n.id !== notifId));
        }
      } else if (event.type === 'delete') {
        setNotificacoes(prev => prev.filter(n => n.id !== notifId));
      }
    });

    return () => unsubscribe();
  }, []);

  const fecharNotificacao = (id) => {
    setNotificacoes(prev => prev.filter(n => n.id !== id));
    setVistas(prev => {
      const novas = prev.includes(id) ? prev : [...prev, id];
      localStorage.setItem('notif_vistas', JSON.stringify(novas));
      return novas;
    });
  };

  // Auto-fecha cada notificação após 30s
  useEffect(() => {
    if (notificacoes.length === 0) return;
    const timers = notificacoes.map(n =>
      setTimeout(() => fecharNotificacao(n.id), 30000)
    );
    return () => timers.forEach(clearTimeout);
  }, [notificacoes.map(n => n.id).join(',')]); // eslint-disable-line

  const fecharTodas = () => {
    const ids = notificacoes.map(n => n.id);
    const novasVistas = [...vistas, ...ids];
    setVistas(novasVistas);
    localStorage.setItem('notif_vistas', JSON.stringify(novasVistas));
    setNotificacoes([]);
  };

  if (notificacoes.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-3 max-w-sm w-full pointer-events-none">
      <AnimatePresence mode="popLayout">
        {notificacoes.slice(0, 3).map((notif, index) => {
          const config = TIPO_CONFIG[notif.tipo] || TIPO_CONFIG.info;
          return (
            <motion.div
              key={notif.id}
              initial={{ opacity: 0, x: 120, scale: 0.85 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 120, scale: 0.85 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25, delay: index * 0.08 }}
              className="pointer-events-auto relative"
            >
              {/* Nuvem de fundo decorativa */}
              <div className="relative">
                {/* Sombra/glow */}
                <div className={`absolute inset-0 bg-gradient-to-r ${config.bg} rounded-2xl blur-md opacity-40 scale-105`} />

                {/* Card principal */}
                <div className={`relative bg-gradient-to-br ${config.bg} rounded-2xl border ${config.border} shadow-2xl overflow-hidden`}>
                  
                  {/* Nuvenzinha decorativa no topo */}
                  <div className="absolute -top-3 -right-2 opacity-10">
                    <Nuvem className="w-24 h-12 text-white" />
                  </div>
                  <div className="absolute -bottom-2 -left-4 opacity-10">
                    <Nuvem className="w-20 h-10 text-white" />
                  </div>

                  {/* Conteúdo */}
                  <div className="relative p-4">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-white/20 rounded-xl flex items-center justify-center text-white flex-shrink-0">
                          {notif.icone ? (
                            <span className="text-base">{notif.icone}</span>
                          ) : (
                            config.icon
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <Bell className="w-3 h-3 text-white/70" />
                            <span className="text-white/70 text-[10px] font-semibold uppercase tracking-wider">
                              {config.label}
                            </span>
                          </div>
                          {notif.titulo && (
                            <p className="text-white font-bold text-sm leading-tight">{notif.titulo}</p>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => fecharNotificacao(notif.id)}
                        className="text-white/60 hover:text-white transition-colors flex-shrink-0 mt-0.5"
                        style={{ minHeight: 'unset', minWidth: 'unset' }}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Mensagem */}
                    <p className="text-white/90 text-sm leading-relaxed pl-10">
                      {notif.mensagem}
                    </p>

                    {/* Assinatura */}
                    {notif.assinatura && (
                      <p className="text-white/50 text-[10px] pl-10 mt-1 italic">
                        — {notif.assinatura}
                      </p>
                    )}

                    {/* Rodapé com data */}
                    <div className="flex items-center justify-between mt-3 pl-10">
                      <span className="text-white/50 text-[10px]">
                        {notif.created_date
                          ? format(new Date(notif.created_date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })
                          : format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })
                        }
                      </span>
                      {/* Bolinha pulsante */}
                      <span className="flex items-center gap-1 text-white/60 text-[10px]">
                        <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                        ao vivo
                      </span>
                    </div>
                  </div>

                  {/* Barra de progresso animada na base */}
                  <div className="h-0.5 bg-white/10">
                    <div className="h-full bg-white/40 animate-[shrink_30s_linear_forwards]" />
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>

      {/* Botão fechar todas se houver mais de 1 */}
      {notificacoes.length > 1 && (
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={fecharTodas}
          className="pointer-events-auto self-end text-xs text-white/70 bg-black/40 hover:bg-black/60 px-3 py-1.5 rounded-full backdrop-blur-sm transition-all"
          style={{ minHeight: 'unset', minWidth: 'unset' }}
        >
          Fechar todas ({notificacoes.length})
        </motion.button>
      )}

      <style>{`
        @keyframes shrink {
          from { width: 100%; }
          to   { width: 0%; }
        }
      `}</style>
    </div>
  );
}