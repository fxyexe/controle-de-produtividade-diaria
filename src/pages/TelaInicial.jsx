import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { createPageUrl } from '@/utils';
import { registrarLog } from '@/lib/logAtividade';

export default function TelaInicial() {
    const navigate = useNavigate();
    const [usuario, setUsuario] = useState('');
    const [senha, setSenha] = useState('');
    const [loading, setLoading] = useState(false);
    const [senhaVisivel, setSenhaVisivel] = useState(false);
    const [erroLogin, setErroLogin] = useState(false);
    const [bloqueioSegundos, setBloqueioSegundos] = useState(0);

    // Contador regressivo do bloqueio por tentativas (15 minutos)
    React.useEffect(() => {
        if (bloqueioSegundos <= 0) return undefined;
        const t = setInterval(() => setBloqueioSegundos(s => Math.max(0, s - 1)), 1000);
        return () => clearInterval(t);
    }, [bloqueioSegundos > 0]);

    React.useEffect(() => {
        // Verifica se já está logado
        const usuarioLogado = localStorage.getItem('usuarioLogado');
        if (usuarioLogado) {
            navigate(createPageUrl('Produtividade'));
        }
    }, [navigate]);

    const handleLogin = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (loading || bloqueioSegundos > 0) return;
        setLoading(true);

        try {
            const response = await base44.functions.invoke('autenticarLogin', { usuario, senha });
            const usuarioEncontrado = response.data;

            if (usuarioEncontrado && usuarioEncontrado.id) {
                setErroLogin(false);
                localStorage.setItem('usuarioLogado', JSON.stringify({
                    id: usuarioEncontrado.id,
                    usuario: usuarioEncontrado.usuario,
                    nome_completo: usuarioEncontrado.nome_completo,
                    tipo: usuarioEncontrado.tipo,
                    setores_permitidos: usuarioEncontrado.setores_permitidos || [],
                    secador_vinculado: usuarioEncontrado.secador_vinculado || '',
                    sessao_token: usuarioEncontrado.sessao_token || '',
                    sessao_iniciada_em: new Date().toISOString()
                }));
                registrarLog({
                    acao: 'login',
                    entidade: 'Acesso',
                    resumo: 'Entrou no sistema',
                });
                toast.success('Login realizado com sucesso!');
                navigate(createPageUrl('Produtividade'));
            } else {
                setErroLogin(true);
            }
        } catch (error) {
            const status = error?.response?.status || error?.status;
            if (status === 401) {
                setErroLogin(true);
            } else if (status === 429) {
                setErroLogin(false);
                const dados = error?.data || error?.response?.data || {};
                setBloqueioSegundos(Math.max(60, Number(dados.bloqueio_segundos) || 15 * 60));
                toast.error(dados.error || 'Muitas tentativas de login. Aguarde alguns minutos antes de tentar novamente');
            } else {
                toast.error('Erro ao fazer login: ' + (error?.message || ''));
                console.error(error);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                <div className="bg-white rounded-2xl shadow-2xl p-8">
                    <div className="text-center mb-8">
                        <img 
                            src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d5bf03adf_image.png" 
                            alt="Brasnile Industrial LTDA" 
                            className="h-20 w-auto object-contain mx-auto mb-4"
                        />
                        <h1 className="text-2xl font-bold text-slate-800">PCP - Brasnile Industrial LTDA</h1>
                        <p className="text-sm text-slate-600 mt-2">Sistema de Planejamento e Controle de Produção</p>
                        <p className="text-xs text-slate-500 mt-1">
                            Gerencie folhas de produtividade, controle de colagem, comissões e estoque em tempo real
                        </p>
                    </div>

                    <div className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">
                                Usuário
                            </label>
                            <Input
                                type="text"
                                value={usuario}
                                onChange={(e) => setUsuario(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleLogin(e)}
                                placeholder="Digite seu usuário"
                                className="h-12"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-2">
                                Senha
                            </label>
                            <div className="relative">
                                <Input
                                    type={senhaVisivel ? 'text' : 'password'}
                                    value={senha}
                                    onChange={(e) => { setSenha(e.target.value); setErroLogin(false); }}
                                    onKeyDown={(e) => e.key === 'Enter' && handleLogin(e)}
                                    placeholder="Digite sua senha"
                                    className="h-12 pr-12"
                                />
                                <button
                                    type="button"
                                    onClick={() => setSenhaVisivel(!senhaVisivel)}
                                    style={{ minHeight: 'unset', minWidth: 'unset' }}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                                >
                                    {senhaVisivel ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                </button>
                            </div>
                        </div>

                        {erroLogin && (
                            <p className="text-sm text-red-600 font-medium -mt-2">
                                ⚠ Usuário ou senha incorreta, verifique as informações.
                            </p>
                        )}

                        {bloqueioSegundos > 0 && (
                            <p className="text-sm text-orange-600 font-medium -mt-2">
                                🔒 Muitas tentativas de login. Aguarde {Math.floor(bloqueioSegundos / 60)}:{String(bloqueioSegundos % 60).padStart(2, '0')} para tentar novamente.
                            </p>
                        )}

                        <button
                            onClick={handleLogin}
                            disabled={loading || bloqueioSegundos > 0}
                            style={{ minHeight: 'unset', minWidth: 'unset' }}
                            className={`w-full h-12 text-base rounded-md font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                                bloqueioSegundos > 0
                                    ? 'bg-slate-400 text-white cursor-not-allowed'
                                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                            }`}
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    Entrando...
                                </>
                            ) : bloqueioSegundos > 0 ? (
                                `Bloqueado — aguarde ${Math.floor(bloqueioSegundos / 60)}:${String(bloqueioSegundos % 60).padStart(2, '0')}`
                            ) : (
                                'Entrar'
                            )}
                        </button>
                    </div>

                    <div className="mt-6 text-center space-y-2">
                        <Link 
                            to={createPageUrl('PoliticaDePrivacidade')} 
                            className="text-xs text-blue-600 hover:text-blue-800 underline"
                        >
                            Política de Privacidade
                        </Link>
                        <p className="text-xs text-slate-500">
                            © 2025 Brasnile Industrial LTDA
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}