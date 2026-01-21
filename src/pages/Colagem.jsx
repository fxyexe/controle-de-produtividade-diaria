import React from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft, ClipboardList, Droplet, Layers } from 'lucide-react';

export default function Colagem() {
    const navigate = useNavigate();

    const opcoes = [
        { nome: 'CONTROLE DE PRODUÇÃO', icon: ClipboardList, ativo: true, rota: 'Produtividade' },
        { nome: 'CONTROLE DE COLA', icon: Droplet, ativo: false, rota: null },
        { nome: 'CONTROLE DE CHAPAS', icon: Layers, ativo: false, rota: null },
    ];

    return (
        <div className="min-h-screen bg-black flex items-center justify-center px-4">
            {/* Container principal */}
            <div className="w-full max-w-md">
                {/* Logo/Título */}
                <div className="text-center mb-8">
                    <h1 className="text-white text-2xl font-bold mb-8">Brasnile Industrial LTDA</h1>
                    
                    {/* PCP com texto por trás */}
                    <div className="relative inline-block mb-8">
                        <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-white/20 text-3xl font-light tracking-wider">
                                <span>Planejamento</span>
                                <span className="mx-8">Controle</span>
                                <span>Produção</span>
                            </span>
                        </div>
                        <h2 className="relative text-white text-7xl font-black tracking-widest">
                            PCP
                        </h2>
                    </div>
                </div>

                {/* Card de Opções */}
                <div className="bg-zinc-800/50 backdrop-blur-xl rounded-3xl p-6 border border-zinc-700/50">
                    {/* Botão Voltar */}
                    <button 
                        onClick={() => navigate(createPageUrl('0Home'))}
                        className="flex items-center gap-2 text-white/70 hover:text-white mb-6 transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span className="text-sm">Voltar</span>
                    </button>

                    <h3 className="text-white text-xl font-semibold text-center mb-6">
                        Selecione a Opção
                    </h3>

                    <div className="space-y-3">
                        {opcoes.map((opcao, idx) => {
                            const Icon = opcao.icon;
                            return (
                                <button
                                    key={idx}
                                    onClick={() => opcao.ativo && navigate(createPageUrl(opcao.rota))}
                                    disabled={!opcao.ativo}
                                    className={`
                                        group relative w-full p-4 rounded-xl text-left transition-all duration-300
                                        ${opcao.ativo 
                                            ? 'bg-zinc-700/80 hover:bg-zinc-600/80 cursor-pointer text-white shadow-lg hover:shadow-xl' 
                                            : 'bg-zinc-800/30 cursor-not-allowed text-white/40 border border-zinc-700/30'
                                        }
                                    `}
                                >
                                    <div className="flex items-center gap-4">
                                        <div className={`
                                            w-10 h-10 rounded-lg flex items-center justify-center transition-all
                                            ${opcao.ativo 
                                                ? 'bg-white/10 text-white' 
                                                : 'bg-white/5 text-white/30'
                                            }
                                        `}>
                                            <Icon className="w-5 h-5" />
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="text-base font-semibold">
                                                {opcao.nome}
                                            </h3>
                                            {!opcao.ativo && (
                                                <p className="text-xs text-white/30 mt-0.5">
                                                    Em breve
                                                </p>
                                            )}
                                        </div>
                                        {opcao.ativo && (
                                            <div className="text-lg text-white/60">
                                                →
                                            </div>
                                        )}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}