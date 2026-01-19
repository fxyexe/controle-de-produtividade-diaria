import React, { useEffect } from 'react';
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
            className="min-h-screen relative overflow-hidden flex items-center justify-center"
            style={{
                background: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 50%, #3b82f6 100%)',
            }}
        >
            {/* Formas decorativas de fundo */}
            <div className="absolute inset-0 overflow-hidden">
                <div 
                    className="absolute -top-1/2 -left-1/4 w-[800px] h-[800px] rounded-full opacity-20"
                    style={{
                        background: 'radial-gradient(circle, rgba(30, 58, 138, 0.8) 0%, transparent 70%)',
                    }}
                ></div>
                <div 
                    className="absolute -bottom-1/3 -right-1/4 w-[600px] h-[600px] rounded-full opacity-20"
                    style={{
                        background: 'radial-gradient(circle, rgba(59, 130, 246, 0.6) 0%, transparent 70%)',
                    }}
                ></div>
            </div>

            {/* Card Central */}
            <div className="relative z-10 w-full max-w-md mx-4">
                {/* Logo */}
                <div className="text-center mb-8">
                    <img 
                        src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/0d49c9bca_image.png"
                        alt="Brasnile Industrial LTDA"
                        className="h-16 mx-auto object-contain drop-shadow-2xl"
                    />
                </div>

                {/* Card de Setores */}
                <div 
                    className="bg-white/10 backdrop-blur-xl rounded-2xl shadow-2xl p-8 border border-white/20"
                    style={{
                        boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
                    }}
                >
                    <h2 className="text-2xl font-bold text-white text-center mb-6">
                        Selecione o Setor
                    </h2>

                    <div className="space-y-3">
                        {setores.map((setor, idx) => {
                            const Icon = setor.icon;
                            return (
                                <button
                                    key={idx}
                                    onClick={() => setor.ativo && navigate(createPageUrl(setor.rota))}
                                    disabled={!setor.ativo}
                                    className={`
                                        group relative w-full p-4 rounded-xl text-left transition-all duration-300
                                        ${setor.ativo 
                                            ? 'bg-blue-500 hover:bg-blue-600 cursor-pointer text-white shadow-lg hover:shadow-xl hover:scale-[1.02]' 
                                            : 'bg-white/5 cursor-not-allowed text-white/40 border border-white/10'
                                        }
                                    `}
                                >
                                    <div className="flex items-center gap-4">
                                        <div className={`
                                            w-12 h-12 rounded-lg flex items-center justify-center transition-all
                                            ${setor.ativo 
                                                ? 'bg-white/20 text-white group-hover:bg-white/30' 
                                                : 'bg-white/5 text-white/30'
                                            }
                                        `}>
                                            <Icon className="w-6 h-6" />
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="text-lg font-semibold">
                                                {setor.nome}
                                            </h3>
                                            {!setor.ativo && (
                                                <p className="text-xs text-white/30 mt-0.5">
                                                    Em breve
                                                </p>
                                            )}
                                        </div>
                                        {setor.ativo && (
                                            <div className="text-xl text-white group-hover:translate-x-1 transition-transform">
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