import React, { useState, useEffect, useRef } from 'react';
import { MessageCircle, X, Send, Loader2, Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { base44 } from '@/api/base44Client';
import { motion, AnimatePresence } from 'framer-motion';

export default function AdminChat({ user }) {
    const [aberto, setAberto] = useState(false);
    const [conversas, setConversas] = useState([]);
    const [conversaSelecionada, setConversaSelecionada] = useState(null);
    const [mensagem, setMensagem] = useState('');
    const [enviando, setEnviando] = useState(false);
    const [naoLidas, setNaoLidas] = useState(0);
    const messagesRef = useRef(null);

    useEffect(() => {
        carregarConversas();
        const unsubscribe = base44.entities.Atendimento.subscribe((event) => {
            carregarConversas();
        });
        return unsubscribe;
    }, []);

    useEffect(() => {
        if (messagesRef.current) {
            messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
        }
    }, [conversaSelecionada?.mensagens]);

    const carregarConversas = async () => {
        const todasConversas = await base44.asServiceRole.entities.Atendimento.list('-ultima_mensagem_hora');
        setConversas(todasConversas);
        const count = todasConversas.filter(c => !c.lido).length;
        setNaoLidas(count);
    };

    const abrirConversa = async (conversa) => {
        setConversaSelecionada(conversa);
        if (!conversa.lido) {
            await base44.asServiceRole.entities.Atendimento.update(conversa.id, { lido: true });
            await carregarConversas();
        }
    };

    const enviarMensagemAdmin = async () => {
        if (!mensagem.trim() || enviando || !conversaSelecionada) return;

        setEnviando(true);
        try {
            const novaMensagem = {
                tipo: 'admin',
                texto: mensagem,
                hora: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
            };

            await base44.asServiceRole.entities.Atendimento.update(conversaSelecionada.id, {
                mensagens: [...conversaSelecionada.mensagens, novaMensagem],
                ultima_mensagem_hora: novaMensagem.hora,
                lido: true
            });

            setMensagem('');
            await carregarConversas();
            
            const atualizada = await base44.asServiceRole.entities.Atendimento.get(conversaSelecionada.id);
            setConversaSelecionada(atualizada);
        } finally {
            setEnviando(false);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            enviarMensagemAdmin();
        }
    };

    return (
        <>
            {/* Badge de notificação */}
            <AnimatePresence>
                {naoLidas > 0 && !aberto && (
                    <motion.div
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        className="fixed bottom-24 right-6 z-50 bg-red-600 text-white rounded-full w-8 h-8 flex items-center justify-center text-xs font-bold shadow-lg"
                    >
                        {naoLidas}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Botão Flutuante */}
            <AnimatePresence>
                {!aberto && (
                    <motion.button
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        onClick={() => setAberto(true)}
                        className={`fixed bottom-6 right-6 z-50 ${naoLidas > 0 ? 'bg-red-600 shadow-red-500/50' : 'bg-gradient-to-r from-blue-600 to-blue-700 shadow-blue-500/50'} text-white rounded-full shadow-2xl transition-all duration-300 hover:scale-110 flex items-center gap-2 px-5 py-3`}
                    >
                        <MessageCircle className="w-5 h-5" />
                        <span className="font-medium">Atendimentos</span>
                    </motion.button>
                )}
            </AnimatePresence>

            {/* Chat Window */}
            <AnimatePresence>
                {aberto && (
                    <motion.div
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.95 }}
                        className="fixed bottom-6 right-6 z-50 w-[420px] max-w-[calc(100vw-3rem)] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[600px]"
                    >
                        {/* Header */}
                        <div className="bg-gradient-to-r from-green-600 to-green-700 text-white p-4 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                                    <MessageCircle className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="font-semibold">Atendimentos</h3>
                                    <p className="text-xs text-green-100">{conversas.length} conversa(s)</p>
                                </div>
                            </div>
                            <button
                                onClick={() => setAberto(false)}
                                className="hover:bg-white/20 rounded-lg p-1 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Content */}
                        <div className="flex-1 flex">
                            {/* Lista de conversas */}
                            <div className={`${conversaSelecionada ? 'hidden md:flex' : 'flex'} w-full md:w-1/3 border-r border-slate-200 flex-col overflow-hidden`}>
                                <div className="flex-1 overflow-y-auto">
                                    {conversas.length === 0 ? (
                                        <div className="p-4 text-center text-slate-500">
                                            <p className="text-sm">Nenhuma conversa ainda</p>
                                        </div>
                                    ) : (
                                        conversas.map(conversa => (
                                            <button
                                                key={conversa.id}
                                                onClick={() => abrirConversa(conversa)}
                                                className={`w-full p-3 border-b border-slate-100 text-left hover:bg-slate-50 transition-colors ${
                                                    !conversa.lido ? 'bg-red-50' : ''
                                                }`}
                                            >
                                                <div className="flex items-center justify-between mb-1">
                                                    <p className={`font-semibold text-sm ${!conversa.lido ? 'text-red-600' : 'text-slate-800'}`}>
                                                        {conversa.nome_usuario}
                                                    </p>
                                                    {!conversa.lido && (
                                                        <div className="w-2 h-2 bg-red-600 rounded-full" />
                                                    )}
                                                </div>
                                                <p className="text-xs text-slate-500 mb-1">{conversa.setor}</p>
                                                <p className="text-xs text-slate-600 truncate">{conversa.mensagens[conversa.mensagens.length - 1]?.texto}</p>
                                            </button>
                                        ))
                                    )}
                                </div>
                            </div>

                            {/* Chat */}
                            {conversaSelecionada && (
                                <div className="flex-1 flex flex-col w-full md:w-2/3">
                                    {/* Header da conversa */}
                                    <div className="p-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                                        <div>
                                            <p className="font-semibold text-sm text-slate-800">{conversaSelecionada.nome_usuario}</p>
                                            <p className="text-xs text-slate-500">{conversaSelecionada.setor}</p>
                                        </div>
                                        <button
                                            onClick={() => setConversaSelecionada(null)}
                                            className="md:hidden hover:bg-slate-200 rounded-lg p-1 transition-colors"
                                        >
                                            <X className="w-5 h-5" />
                                        </button>
                                    </div>

                                    {/* Mensagens */}
                                    <div
                                        ref={messagesRef}
                                        className="flex-1 overflow-y-auto p-3 space-y-3 bg-white"
                                    >
                                        {conversaSelecionada.mensagens.map((msg, idx) => (
                                            <div
                                                key={idx}
                                                className={`flex ${msg.tipo === 'admin' ? 'justify-end' : 'justify-start'}`}
                                            >
                                                <div
                                                    className={`max-w-[70%] rounded-2xl px-3 py-2 text-sm ${
                                                        msg.tipo === 'admin'
                                                            ? 'bg-green-600 text-white'
                                                            : 'bg-slate-200 text-slate-800'
                                                    }`}
                                                >
                                                    <p>{msg.texto}</p>
                                                    <p className={`text-xs mt-1 ${msg.tipo === 'admin' ? 'text-green-100' : 'text-slate-600'}`}>
                                                        {msg.hora}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Input */}
                                    <div className="p-3 border-t border-slate-200 bg-white">
                                        <div className="flex gap-2">
                                            <Textarea
                                                placeholder="Digite sua resposta..."
                                                value={mensagem}
                                                onChange={(e) => setMensagem(e.target.value)}
                                                onKeyPress={handleKeyPress}
                                                className="resize-none h-10 min-h-0"
                                                disabled={enviando}
                                            />
                                            <Button
                                                onClick={enviarMensagemAdmin}
                                                disabled={!mensagem.trim() || enviando}
                                                className="bg-green-600 hover:bg-green-700"
                                                size="icon"
                                            >
                                                {enviando ? (
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                ) : (
                                                    <Send className="w-4 h-4" />
                                                )}
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}