import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import AdminChat from './AdminChat';

export default function ChatAtendimento() {
    const [user, setUser] = useState(null);
    const [aberto, setAberto] = useState(false);
    const [mensagens, setMensagens] = useState([
        {
            tipo: 'sistema',
            texto: 'Olá! Seja bem-vindo ao atendimento online! Como posso ajudar você?',
            hora: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        }
    ]);
    const [mensagem, setMensagem] = useState('');
    const [nome, setNome] = useState('');
    const [setor, setSetor] = useState('');
    const [etapa, setEtapa] = useState('inicial'); // inicial, chat
    const [enviando, setEnviando] = useState(false);
    const [conversaId, setConversaId] = useState(null);
    const mensagensRef = useRef(null);

    useEffect(() => {
        if (mensagensRef.current) {
            mensagensRef.current.scrollTop = mensagensRef.current.scrollHeight;
        }
    }, [mensagens]);

    useEffect(() => {
        if (!conversaId || etapa !== 'chat') return;

        const unsubscribe = base44.entities.Atendimento.subscribe((event) => {
            if (event.id === conversaId) {
                setMensagens(event.data.mensagens || []);
            }
        });

        return unsubscribe;
    }, [conversaId, etapa]);

    const iniciarChat = () => {
        if (!nome.trim() || !setor.trim()) {
            toast.error('Por favor, preencha seu nome e selecione o setor');
            return;
        }
        setEtapa('chat');
        setMensagens([{
            tipo: 'sistema',
            texto: `Olá ${nome}! Estou aqui para ajudar. Digite sua mensagem abaixo.`,
            hora: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        }]);
    };

    const enviarMensagem = async () => {
        if (!mensagem.trim() || enviando) return;

        const novaMensagem = {
            tipo: 'usuario',
            texto: mensagem,
            hora: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        };

        setMensagens(prev => [...prev, novaMensagem]);
        setMensagem('');
        setEnviando(true);

        try {
            const response = await base44.functions.invoke('enviarMensagemAtendimento', {
                nome,
                setor,
                mensagem: mensagem,
                dataHora: new Date().toISOString()
            });

            if (response.data.conversaId) {
                setConversaId(response.data.conversaId);
            }

            setMensagens(prev => [...prev, {
                tipo: 'sistema',
                texto: 'Mensagem enviada! Entrarei em contato em breve.',
                hora: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
            }]);
        } catch (error) {
            toast.error('Erro ao enviar mensagem. Tente novamente.');
        } finally {
            setEnviando(false);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (etapa === 'inicial') {
                iniciarChat();
            } else {
                enviarMensagem();
            }
        }
    };

    useEffect(() => {
        const carregarUsuario = async () => {
            try {
                const userData = await base44.auth.me();
                setUser(userData);
            } catch (error) {
                setUser(null);
            }
        };
        carregarUsuario();
    }, []);

    if (user?.email === 'pecaftw99@gmail.com') {
        return <AdminChat user={user} />;
    }

    return (
        <>
            {/* Botão Flutuante */}
            <AnimatePresence>
                {!aberto && (
                    <motion.button
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        onClick={() => setAberto(true)}
                        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-full shadow-2xl hover:shadow-blue-500/50 transition-all duration-300 hover:scale-110 flex items-center gap-2 px-5 py-3"
                    >
                        <MessageCircle className="w-5 h-5" />
                        <span className="font-medium">PCP</span>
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
                        className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-[380px] max-w-[calc(100vw-3rem)] bg-white rounded-2xl shadow-2xl overflow-hidden"
                    >
                        {/* Header */}
                        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                                    <MessageCircle className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="font-semibold">Atendimento Online</h3>
                                    <p className="text-xs text-blue-100">Estamos aqui para ajudar</p>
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
                        <div className="h-[400px] flex flex-col">
                            {etapa === 'inicial' ? (
                                <div className="p-6 flex-1 flex flex-col justify-center">
                                    <div className="text-center mb-6">
                                        <h4 className="text-lg font-semibold text-slate-800 mb-2">
                                            Olá! Seja bem-vindo
                                        </h4>
                                        <p className="text-sm text-slate-600">
                                            Para começar, precisamos de algumas informações
                                        </p>
                                    </div>
                                    <div className="space-y-3">
                                        <Input
                                            placeholder="Seu nome"
                                            value={nome}
                                            onChange={(e) => setNome(e.target.value)}
                                            onKeyPress={handleKeyPress}
                                        />
                                        <select
                                            value={setor}
                                            onChange={(e) => setSetor(e.target.value)}
                                            className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                                        >
                                            <option value="">Selecione seu setor</option>
                                            <option value="colagem">Colagem</option>
                                            <option value="acabamento">Acabamento</option>
                                            <option value="secador">Secador</option>
                                            <option value="laminadora">Laminadora</option>
                                            <option value="estoque">Estoque</option>
                                        </select>
                                        <Button
                                            onClick={iniciarChat}
                                            className="w-full bg-blue-600 hover:bg-blue-700"
                                        >
                                            Iniciar Atendimento
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    {/* Messages */}
                                    <div
                                        ref={mensagensRef}
                                        className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50"
                                    >
                                        {mensagens.map((msg, idx) => (
                                            <div
                                                key={idx}
                                                className={`flex ${msg.tipo === 'usuario' ? 'justify-end' : 'justify-start'}`}
                                            >
                                                <div
                                                    className={`max-w-[80%] rounded-2xl px-4 py-2 ${
                                                        msg.tipo === 'usuario'
                                                            ? 'bg-blue-600 text-white'
                                                            : 'bg-white text-slate-800 border border-slate-200'
                                                    }`}
                                                >
                                                    <p className="text-sm">{msg.texto}</p>
                                                    <p
                                                        className={`text-xs mt-1 ${
                                                            msg.tipo === 'usuario'
                                                                ? 'text-blue-100'
                                                                : 'text-slate-400'
                                                        }`}
                                                    >
                                                        {msg.hora}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Input */}
                                    <div className="p-4 border-t border-slate-200 bg-white">
                                        <div className="flex gap-2">
                                            <Textarea
                                                placeholder="Digite sua mensagem..."
                                                value={mensagem}
                                                onChange={(e) => setMensagem(e.target.value)}
                                                onKeyPress={handleKeyPress}
                                                className="resize-none h-10 min-h-0"
                                                disabled={enviando}
                                            />
                                            <Button
                                                onClick={enviarMensagem}
                                                disabled={!mensagem.trim() || enviando}
                                                className="bg-blue-600 hover:bg-blue-700"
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
                                </>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}