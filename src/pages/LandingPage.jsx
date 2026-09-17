import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Lock, FileText, Users, ChevronRight } from 'lucide-react';

export default function LandingPage() {
    const navigate = useNavigate();

    useEffect(() => {
        // Se já está autenticado no sistema interno, entra direto no app
        if (localStorage.getItem('usuarioLogado')) {
            navigate('/Produtividade', { replace: true });
        }
    }, []);

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 text-white flex flex-col">

            {/* Header */}
            <header className="px-6 py-5 flex items-center justify-between border-b border-slate-700">
                <div className="flex items-center gap-3">
                    <img
                        src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d5bf03adf_image.png"
                        alt="Brasnile Industrial LTDA"
                        className="h-12 w-auto object-contain"
                    />
                </div>
                <Link
                    to="/TelaInicial"
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors"
                >
                    Acessar Sistema <ChevronRight className="w-4 h-4" />
                </Link>
            </header>

            {/* Hero */}
            <main className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center">
                <div className="max-w-2xl">
                    <span className="inline-block bg-blue-600/20 text-blue-300 text-xs font-semibold px-3 py-1 rounded-full border border-blue-500/30 mb-6 uppercase tracking-wider">
                        Sistema Interno
                    </span>
                    <h1 className="text-4xl sm:text-5xl font-bold leading-tight mb-3">
                        Brasnile Industrial LTDA
                    </h1>
                    <p className="text-blue-300 text-xl font-semibold mb-6">
                        PCP — Planejamento e Controle de Produção
                    </p>
                    <p className="text-slate-300 text-lg mb-10">
                        Sistema interno de gestão da produção de compensados da Brasnile Industrial LTDA:
                        controle e acompanhamento da produção, qualidade, secador, estoque e quadro
                        operacional. Acesso restrito a funcionários autorizados.
                    </p>
                    <Link
                        to="/TelaInicial"
                        className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-8 py-3.5 rounded-lg text-base font-semibold transition-colors shadow-lg"
                    >
                        Entrar no Sistema <ChevronRight className="w-5 h-5" />
                    </Link>
                </div>

                {/* O que o sistema faz */}
                <div className="mt-20 max-w-3xl w-full">
                    <h2 className="text-xl font-bold text-white mb-6">O que o sistema faz</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-left">
                        <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-6">
                            <h3 className="font-semibold text-white mb-1">Controle de Produção</h3>
                            <p className="text-slate-400 text-sm">Acompanhamento da produtividade das equipes de colagem por hora e turno, com metas, rankings em tempo real e painéis de TV para a fábrica.</p>
                        </div>
                        <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-6">
                            <h3 className="font-semibold text-white mb-1">Controle de Qualidade</h3>
                            <p className="text-slate-400 text-sm">Folhas digitais de inspeção de acabamento, secadores, laminação e colagem, com medições de espessura, umidade, temperatura e assinatura digital do responsável.</p>
                        </div>
                        <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-6">
                            <h3 className="font-semibold text-white mb-1">Estoque e Expedição</h3>
                            <p className="text-slate-400 text-sm">Registro de saídas de estoque de compensado e controle de pedidos e contratos em produção.</p>
                        </div>
                        <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-6">
                            <h3 className="font-semibold text-white mb-1">Gestão de Pessoas</h3>
                            <p className="text-slate-400 text-sm">Quadro operacional com alocação de funcionários por setor, posto de trabalho e turno, com histórico de movimentações.</p>
                        </div>
                    </div>
                </div>

                {/* Features */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-20 max-w-3xl w-full">
                    <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-6 text-left">
                        <Users className="w-8 h-8 text-blue-400 mb-3" />
                        <h3 className="font-semibold text-white mb-1">Acesso Controlado</h3>
                        <p className="text-slate-400 text-sm">Apenas funcionários autorizados têm acesso ao sistema.</p>
                    </div>
                    <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-6 text-left">
                        <Lock className="w-8 h-8 text-green-400 mb-3" />
                        <h3 className="font-semibold text-white mb-1">Dados Seguros</h3>
                        <p className="text-slate-400 text-sm">Comunicação criptografada e autenticação via Google OAuth.</p>
                    </div>
                    <div className="bg-slate-800/60 border border-slate-700 rounded-xl p-6 text-left">
                        <Shield className="w-8 h-8 text-purple-400 mb-3" />
                        <h3 className="font-semibold text-white mb-1">Privacidade</h3>
                        <p className="text-slate-400 text-sm">Seus dados são usados somente para fins operacionais internos.</p>
                    </div>
                </div>
            </main>

            {/* Footer */}
            <footer className="px-6 py-6 border-t border-slate-700 text-center text-sm text-slate-400">
                <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 mb-3">
                    <Link to="/PoliticaDePrivacidade" className="hover:text-white transition-colors flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5" /> Política de Privacidade
                    </Link>
                    <Link to="/TermosDeServico" className="hover:text-white transition-colors flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5" /> Termos de Serviço
                    </Link>
                </div>
                <p>© 2026 Brasnile Industrial LTDA — Todos os direitos reservados</p>
            </footer>
        </div>
    );
}