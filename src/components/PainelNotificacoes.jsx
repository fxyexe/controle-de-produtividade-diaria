import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Plus, Trash2, Send, X, Megaphone, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const TIPOS = [
  { value: 'atualizacao', label: '⚡ Atualização', bg: 'bg-purple-100 text-purple-700 border-purple-300' },
  { value: 'info',        label: 'ℹ️ Informação',  bg: 'bg-blue-100 text-blue-700 border-blue-300' },
  { value: 'sucesso',     label: '✅ Sucesso',      bg: 'bg-green-100 text-green-700 border-green-300' },
  { value: 'alerta',      label: '⚠️ Alerta',       bg: 'bg-amber-100 text-amber-700 border-amber-300' },
];

export default function PainelNotificacoes({ collapsed = false }) {
  const [aberto, setAberto] = useState(false);
  const [notificacoes, setNotificacoes] = useState([]);
  const [form, setForm] = useState({ titulo: '', mensagem: '', tipo: 'atualizacao', icone: '' });
  const [enviando, setEnviando] = useState(false);

  const TEMPLATES = [
    {
      label: '🔄 F5',
      titulo: '🔄 Sistema Atualizado',
      mensagem: 'O sistema foi atualizado com melhorias e correções. Por favor, pressione F5 (ou recarregue a página) para aplicar as atualizações.',
      tipo: 'atualizacao',
      icone: '🔄',
    },
    {
      label: '🐛 Correção',
      titulo: '🐛 Correção Aplicada',
      mensagem: 'Uma correção foi aplicada no sistema. Recarregue a página (F5) para garantir o funcionamento correto.',
      tipo: 'sucesso',
      icone: '🐛',
    },
    {
      label: '⚠️ Aviso',
      titulo: '',
      mensagem: '',
      tipo: 'alerta',
      icone: '⚠️',
    },
  ];

  useEffect(() => {
    if (!aberto) return;
    base44.entities.Notificacao.list('-created_date', 20).then(setNotificacoes).catch(() => {});
  }, [aberto]);

  const enviar = async () => {
    if (!form.mensagem.trim()) { toast.error('Digite uma mensagem'); return; }
    setEnviando(true);
    try {
      await base44.entities.Notificacao.create({
        titulo: form.titulo || '',
        mensagem: form.mensagem,
        tipo: form.tipo,
        icone: form.icone || '',
        ativa: true,
        assinatura: 'Att. Ruan Ribeiro — IT Developer',
      });
      setForm({ titulo: '', mensagem: '', tipo: 'atualizacao', icone: '' });
      const lista = await base44.entities.Notificacao.list('-created_date', 20);
      setNotificacoes(lista);
      toast.success('Notificação enviada para todos!');
    } catch (e) {
      toast.error('Erro ao enviar: ' + e.message);
    }
    setEnviando(false);
  };

  const excluir = async (id) => {
    await base44.entities.Notificacao.delete(id);
    setNotificacoes(prev => prev.filter(n => n.id !== id));
  };

  const desativar = async (id) => {
    await base44.entities.Notificacao.update(id, { ativa: false });
    setNotificacoes(prev => prev.map(n => n.id === id ? { ...n, ativa: false } : n));
  };

  return (
    <div className="relative">
      <button
        onClick={() => setAberto(!aberto)}
        title="Notificações"
        style={{ minHeight: 'unset', minWidth: 'unset' }}
        className={`w-full flex items-center rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-medium transition-colors ${collapsed ? 'justify-center p-3' : 'gap-3 px-4 py-3'}`}
      >
        <Megaphone className="w-5 h-5 shrink-0" />
        {!collapsed && 'Notificações'}
        {!collapsed && <ChevronDown className={`w-4 h-4 ml-auto transition-transform ${aberto ? 'rotate-180' : ''}`} />}
      </button>

      <AnimatePresence>
        {aberto && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-full mb-2 left-0 right-0 bg-card border border-border rounded-2xl shadow-2xl z-50 overflow-hidden"
            style={{ minWidth: '320px' }}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-white">
                <Bell className="w-4 h-4" />
                <span className="font-bold text-sm">Enviar Notificação</span>
              </div>
              <button onClick={() => setAberto(false)} style={{ minHeight: 'unset', minWidth: 'unset' }} className="text-white/70 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Formulário */}
            <div className="p-4 space-y-3 border-b border-border">
              {/* Templates rápidos */}
              <div className="flex gap-1.5 flex-wrap">
                <span className="text-[10px] text-muted-foreground self-center font-semibold uppercase tracking-wide">Templates:</span>
                {TEMPLATES.map(t => (
                  <button
                    key={t.label}
                    onClick={() => setForm({ titulo: t.titulo, mensagem: t.mensagem, tipo: t.tipo, icone: t.icone })}
                    style={{ minHeight: 'unset', minWidth: 'unset' }}
                    className="px-2.5 py-1 rounded-full text-xs font-semibold border bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200 transition-all"
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              {/* Tipo */}
              <div className="flex flex-wrap gap-1.5">
                {TIPOS.map(t => (
                  <button
                    key={t.value}
                    onClick={() => setForm(f => ({ ...f, tipo: t.value }))}
                    style={{ minHeight: 'unset', minWidth: 'unset' }}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-all ${form.tipo === t.value ? t.bg + ' ring-2 ring-offset-1 ring-amber-400' : 'bg-muted text-muted-foreground border-border hover:bg-accent'}`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              {/* Ícone + Título */}
              <div className="flex gap-2">
                <Input
                  value={form.icone}
                  onChange={e => setForm(f => ({ ...f, icone: e.target.value }))}
                  placeholder="🔔"
                  className="w-14 text-center text-lg"
                />
                <Input
                  value={form.titulo}
                  onChange={e => setForm(f => ({ ...f, titulo: e.target.value }))}
                  placeholder="Título (opcional)"
                  className="flex-1 text-sm"
                />
              </div>
              {/* Mensagem */}
              <textarea
                value={form.mensagem}
                onChange={e => setForm(f => ({ ...f, mensagem: e.target.value }))}
                placeholder="Digite a mensagem para todos os usuários..."
                rows={3}
                className="w-full text-sm border border-input rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-amber-400 bg-background"
              />
              <Button
                onClick={enviar}
                disabled={enviando || !form.mensagem.trim()}
                className="w-full bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold"
              >
                {enviando ? (
                  <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> Enviando...</span>
                ) : (
                  <span className="flex items-center gap-2"><Send className="w-4 h-4" /> Enviar para Todos</span>
                )}
              </Button>
            </div>

            {/* Lista histórico */}
            <div className="max-h-56 overflow-y-auto">
              {notificacoes.length === 0 ? (
                <p className="text-center text-xs text-muted-foreground py-6">Nenhuma notificação enviada ainda</p>
              ) : (
                notificacoes.map(n => (
                  <div key={n.id} className={`flex items-start gap-2 px-4 py-2.5 border-b border-border last:border-0 ${!n.ativa ? 'opacity-40' : ''}`}>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        {n.icone && <span className="text-sm">{n.icone}</span>}
                        {n.titulo && <span className="text-xs font-semibold text-foreground truncate">{n.titulo}</span>}
                        <span className="text-[10px] text-muted-foreground ml-auto whitespace-nowrap">
                          {n.created_date ? format(new Date(n.created_date), 'dd/MM HH:mm', { locale: ptBR }) : ''}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{n.mensagem}</p>
                    </div>
                    <div className="flex gap-1 flex-shrink-0">
                      {n.ativa && (
                        <button onClick={() => desativar(n.id)} style={{ minHeight: 'unset', minWidth: 'unset' }} className="text-amber-500 hover:text-amber-700 text-xs px-1" title="Desativar">
                          <X className="w-3 h-3" />
                        </button>
                      )}
                      <button onClick={() => excluir(n.id)} style={{ minHeight: 'unset', minWidth: 'unset' }} className="text-red-400 hover:text-red-600 text-xs px-1" title="Excluir">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}