import React from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from "@/components/ui/button";
import { Layers, Wind, Combine, Package } from "lucide-react";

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
            icon: Combine, 
            ativo: true,
            rota: createPageUrl('Produtividade')
        },
        { 
            nome: 'ACABAMENTO', 
            icon: Package, 
            ativo: false,
            rota: null
        }
    ];

    return (
        <div className="min-h-screen flex">
            {/* Lado Esquerdo - Branco com Logo */}
            <div className="w-1/2 bg-white relative overflow-hidden flex items-center justify-center">
                {/* Linhas decorativas */}
                <div className="absolute inset-0 overflow-hidden">
                    <svg className="absolute w-full h-full" viewBox="0 0 500 800" preserveAspectRatio="none">
                        <path d="M 50,100 Q 150,200 100,400 T 80,700" stroke="#3b82f6" strokeWidth="2" fill="none" opacity="0.15"/>
                        <path d="M 100,80 Q 200,180 150,380 T 130,680" stroke="#3b82f6" strokeWidth="2" fill="none" opacity="0.2"/>
                        <path d="M 150,60 Q 250,160 200,360 T 180,660" stroke="#3b82f6" strokeWidth="2" fill="none" opacity="0.25"/>
                    </svg>
                </div>

                {/* Logo */}
                <div className="relative z-10">
                    <img 
                        src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d6b3cd22b_image.png"
                        alt="Brasnile Industrial LTDA"
                        className="h-48 object-contain"
                    />
                </div>
            </div>

            {/* Lado Direito - Azul com Botões */}
            <div className="w-1/2 bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center p-12">
                <div className="w-full max-w-md">
                    <div className="bg-white rounded-2xl shadow-2xl p-8">
                        <h2 className="text-2xl font-bold text-center text-slate-800 mb-2">
                            Selecione o Setor
                        </h2>
                        <p className="text-sm text-center text-slate-500 mb-8">
                            Escolha o setor que deseja acessar
                        </p>

                        <div className="space-y-4">
                            {setores.map((setor) => {
                                const Icon = setor.icon;
                                return (
                                    <Button
                                        key={setor.nome}
                                        onClick={() => setor.ativo && navigate(setor.rota)}
                                        disabled={!setor.ativo}
                                        className={`w-full h-14 text-lg font-semibold flex items-center justify-center gap-3 transition-all duration-200 ${
                                            setor.ativo
                                                ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl hover:scale-105'
                                                : 'bg-slate-200 text-slate-400 cursor-not-allowed opacity-60'
                                        }`}
                                    >
                                        <Icon className="w-5 h-5" />
                                        {setor.nome}
                                        {!setor.ativo && (
                                            <span className="text-xs ml-2 bg-slate-300 px-2 py-0.5 rounded">
                                                Em breve
                                            </span>
                                        )}
                                    </Button>
                                );
                            })}
                        </div>

                        <div className="mt-8 text-center">
                            <p className="text-xs text-slate-400">
                                Brasnile Industrial LTDA
                            </p>
                            <p className="text-xs text-slate-400 mt-1">
                                Sistema de Gestão de Produção
                            </p>
                        </div>
                    </div>

                    <div className="mt-6 text-center text-white text-xs opacity-70">
                        Versão 1.0.0
                    </div>
                </div>
            </div>
        </div>
    );
}