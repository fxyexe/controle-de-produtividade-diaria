import React from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Package, Archive, PaintBucket, Wind, Layers, Warehouse } from 'lucide-react';
import { motion } from 'framer-motion';

export default function AAAHome() {
    const navigate = useNavigate();

    const setores = [
        { nome: 'COLAGEM', icon: Package, ativo: true, rota: 'Colagem' },
        { nome: 'ACABAMENTO', icon: PaintBucket, ativo: false, rota: '' },
        { nome: 'SECADOR', icon: Wind, ativo: false, rota: '' },
        { nome: 'LAMINADORA', icon: Layers, ativo: false, rota: '' },
        { nome: 'ESTOQUE', icon: Warehouse, ativo: false, rota: '' },
    ];

    return (
        <div className="h-screen bg-black flex items-center justify-center px-4 overflow-hidden">
            {/* Container principal */}
            <div className="w-full max-w-md">
                {/* PCP com texto animado */}
                <div className="mb-8 flex flex-col items-center justify-center">
                    <h2 className="text-white text-6xl font-black tracking-widest mb-4">
                        PCP
                    </h2>
                    <div className="relative w-full h-8 flex items-center justify-center">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 1.5, delay: 0.3 }}
                            className="flex gap-2 text-white text-xl font-light tracking-wide"
                        >
                            <span>Planejamento</span>
                            <span>e Controle de</span>
                            <span>Produção</span>
                        </motion.div>
                    </div>
                </div>

                {/* Card de Setores */}
                <div className="bg-zinc-800/50 backdrop-blur-xl rounded-3xl p-6 border border-zinc-700/50">
                    <h3 className="text-white text-xl font-semibold text-center mb-6">
                        Selecione o Setor
                    </h3>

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
                                            ? 'bg-zinc-700/80 hover:bg-zinc-600/80 cursor-pointer text-white shadow-lg hover:shadow-xl' 
                                            : 'bg-zinc-800/30 cursor-not-allowed text-white/40 border border-zinc-700/30'
                                        }
                                    `}
                                >
                                    <div className="flex items-center gap-4">
                                        <div className={`
                                            w-10 h-10 rounded-lg flex items-center justify-center transition-all
                                            ${setor.ativo 
                                                ? 'bg-white/10 text-white' 
                                                : 'bg-white/5 text-white/30'
                                            }
                                        `}>
                                            <Icon className="w-5 h-5" />
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="text-base font-semibold">
                                                {setor.nome}
                                            </h3>
                                        </div>
                                        {setor.ativo && (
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

                {/* Logo/Título - Embaixo */}
                <div className="text-center mt-8">
                    <h1 className="text-white text-2xl font-bold">Brasnile Industrial LTDA</h1>
                </div>
            </div>
        </div>
    );
}