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
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-slate-50 to-blue-50">
            <div className="max-w-[1600px] mx-auto px-4 py-12">
                <div className="grid lg:grid-cols-2 gap-12 items-center">
                    {/* Logo lado esquerdo com fundo branco */}
                    <div className="bg-white rounded-3xl shadow-2xl p-16 flex items-center justify-center border border-slate-100">
                        <img 
                            src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/0d49c9bca_image.png"
                            alt="Brasnile Industrial LTDA"
                            className="max-w-full h-auto object-contain"
                            style={{ maxHeight: '200px' }}
                        />
                    </div>

                    {/* Botões de setores lado direito */}
                    <div className="space-y-6">
                        <div className="mb-10">
                            <h1 className="text-5xl font-bold bg-gradient-to-r from-slate-800 to-blue-900 bg-clip-text text-transparent mb-3">
                                Selecione o Setor
                            </h1>
                            <p className="text-lg text-slate-600">
                                Escolha uma das opções abaixo para acessar o sistema
                            </p>
                        </div>

                        <div className="grid grid-cols-1 gap-5">
                            {setores.map((setor, idx) => {
                                const Icon = setor.icon;
                                return (
                                    <button
                                        key={idx}
                                        onClick={() => setor.ativo && navigate(createPageUrl(setor.rota))}
                                        disabled={!setor.ativo}
                                        className={`
                                            group relative p-8 rounded-2xl border-2 text-left transition-all duration-300
                                            ${setor.ativo 
                                                ? 'bg-gradient-to-r from-blue-600 to-blue-700 border-blue-600 hover:shadow-2xl hover:shadow-blue-500/50 hover:scale-[1.02] cursor-pointer text-white' 
                                                : 'bg-white border-slate-200 opacity-50 cursor-not-allowed text-slate-400'
                                            }
                                        `}
                                    >
                                        <div className="flex items-center gap-6">
                                            <div className={`
                                                w-16 h-16 rounded-2xl flex items-center justify-center transition-all
                                                ${setor.ativo 
                                                    ? 'bg-white/20 text-white group-hover:bg-white/30 group-hover:scale-110' 
                                                    : 'bg-slate-100 text-slate-400'
                                                }
                                            `}>
                                                <Icon className="w-8 h-8" />
                                            </div>
                                            <div className="flex-1">
                                                <h3 className="text-2xl font-bold tracking-wide mb-1">
                                                    {setor.nome}
                                                </h3>
                                                {!setor.ativo && (
                                                    <p className="text-sm text-slate-400">
                                                        Em breve
                                                    </p>
                                                )}
                                            </div>
                                            {setor.ativo && (
                                                <div className="text-3xl text-white group-hover:translate-x-2 transition-transform">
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