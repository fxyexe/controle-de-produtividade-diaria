import React from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Layers, Wind, Package, Scissors } from 'lucide-react';

export default function Home() {
    const navigate = useNavigate();

    const setores = [
        { 
            nome: 'LAMINAÇÃO', 
            icon: Layers, 
            ativo: false, 
            rota: null 
        },
        { 
            nome: 'SECADOR', 
            icon: Wind, 
            ativo: false, 
            rota: null 
        },
        { 
            nome: 'COLAGEM', 
            icon: Package, 
            ativo: true, 
            rota: 'Produtividade' 
        },
        { 
            nome: 'ACABAMENTO', 
            icon: Scissors, 
            ativo: false, 
            rota: null 
        }
    ];

    return (
        <div 
            className="min-h-screen relative overflow-hidden"
            style={{
                background: 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 25%, #2563eb 50%, #3b82f6 75%, #60a5fa 100%)',
            }}
        >
            {/* Efeitos de fundo decorativos */}
            <div className="absolute inset-0 opacity-10">
                <div className="absolute top-0 left-0 w-96 h-96 bg-white rounded-full blur-3xl transform -translate-x-1/2 -translate-y-1/2"></div>
                <div className="absolute bottom-0 right-0 w-96 h-96 bg-white rounded-full blur-3xl transform translate-x-1/2 translate-y-1/2"></div>
            </div>

            <div className="relative max-w-[1400px] mx-auto px-6 py-16">
                <div className="grid lg:grid-cols-2 gap-16 items-center min-h-[calc(100vh-8rem)]">
                    {/* Logo lado esquerdo com fundo branco/transparente */}
                    <div className="bg-white/10 backdrop-blur-lg rounded-3xl shadow-2xl p-16 flex items-center justify-center border border-white/20">
                        <img 
                            src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/0d49c9bca_image.png"
                            alt="Brasnile Industrial LTDA"
                            className="max-w-full h-auto object-contain drop-shadow-2xl"
                            style={{ maxHeight: '220px' }}
                        />
                    </div>

                    {/* Card de setores lado direito */}
                    <div className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl p-10 border border-white/20">
                        <div className="mb-8">
                            <h1 className="text-4xl font-bold text-slate-800 mb-3">
                                Selecione o Setor
                            </h1>
                            <p className="text-lg text-slate-600">
                                Escolha uma das opções abaixo para acessar o sistema
                            </p>
                        </div>

                        <div className="space-y-4">
                            {setores.map((setor, idx) => {
                                const Icon = setor.icon;
                                return (
                                    <button
                                        key={idx}
                                        onClick={() => setor.ativo && navigate(createPageUrl(setor.rota))}
                                        disabled={!setor.ativo}
                                        className={`
                                            group relative w-full p-6 rounded-xl border-2 text-left transition-all duration-300
                                            ${setor.ativo 
                                                ? 'bg-gradient-to-r from-blue-600 to-blue-700 border-blue-600 hover:shadow-xl hover:shadow-blue-500/50 hover:scale-[1.02] cursor-pointer text-white' 
                                                : 'bg-slate-50 border-slate-200 opacity-50 cursor-not-allowed text-slate-400'
                                            }
                                        `}
                                    >
                                        <div className="flex items-center gap-5">
                                            <div className={`
                                                w-14 h-14 rounded-xl flex items-center justify-center transition-all
                                                ${setor.ativo 
                                                    ? 'bg-white/20 text-white group-hover:bg-white/30 group-hover:scale-110' 
                                                    : 'bg-slate-200 text-slate-400'
                                                }
                                            `}>
                                                <Icon className="w-7 h-7" />
                                            </div>
                                            <div className="flex-1">
                                                <h3 className="text-xl font-bold tracking-wide">
                                                    {setor.nome}
                                                </h3>
                                                {!setor.ativo && (
                                                    <p className="text-sm text-slate-400 mt-0.5">
                                                        Em breve
                                                    </p>
                                                )}
                                            </div>
                                            {setor.ativo && (
                                                <div className="text-2xl text-white group-hover:translate-x-2 transition-transform">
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
        </div>
    );
}