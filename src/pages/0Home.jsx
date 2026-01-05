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
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50 flex items-center justify-center">
            <div className="w-full max-w-7xl mx-auto px-4">
                <div className="grid md:grid-cols-2 gap-8 items-center">
                    {/* Logo lado esquerdo */}
                    <div className="bg-white rounded-3xl shadow-2xl p-12 flex items-center justify-center">
                        <img 
                            src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/0d49c9bca_image.png"
                            alt="Brasnile Industrial LTDA"
                            className="h-40 object-contain"
                        />
                    </div>

                    {/* Botões de setores lado direito */}
                    <div className="space-y-4">
                        <div className="mb-8">
                            <h1 className="text-4xl font-bold text-slate-800 mb-2">
                                Selecione o Setor
                            </h1>
                            <p className="text-slate-600">
                                Escolha uma das opções abaixo para acessar o sistema
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-4">
                            {setores.map((setor, idx) => {
                                const Icon = setor.icon;
                                return (
                                    <button
                                        key={idx}
                                        onClick={() => setor.ativo && navigate(createPageUrl(setor.rota))}
                                        disabled={!setor.ativo}
                                        className={`
                                            group relative p-6 rounded-2xl border-2 text-left transition-all duration-300
                                            ${setor.ativo 
                                                ? 'bg-gradient-to-r from-blue-600 to-blue-700 border-blue-600 hover:shadow-2xl hover:scale-105 cursor-pointer text-white' 
                                                : 'bg-white border-slate-200 opacity-60 cursor-not-allowed text-slate-400'
                                            }
                                        `}
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className={`
                                                w-14 h-14 rounded-xl flex items-center justify-center
                                                ${setor.ativo 
                                                    ? 'bg-white/20 text-white group-hover:bg-white/30' 
                                                    : 'bg-slate-100 text-slate-400'
                                                }
                                            `}>
                                                <Icon className="w-7 h-7" />
                                            </div>
                                            <div className="flex-1">
                                                <h3 className="text-xl font-bold tracking-wide">
                                                    {setor.nome}
                                                </h3>
                                                {!setor.ativo && (
                                                    <p className="text-sm mt-1 text-slate-400">
                                                        Em breve
                                                    </p>
                                                )}
                                            </div>
                                            {setor.ativo && (
                                                <div className="text-white group-hover:translate-x-1 transition-transform">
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