import React from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { FileText } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Colagem() {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-black flex items-center justify-center px-4">
            <div className="w-full max-w-md">
                {/* PCP com texto animado */}
                <div className="mb-12 flex flex-col items-center justify-center">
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

                {/* Botão FOLHA */}
                <motion.button
                    onClick={() => navigate(createPageUrl('Produtividade'))}
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.5 }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="w-full bg-gradient-to-br from-zinc-700 to-zinc-800 hover:from-zinc-600 hover:to-zinc-700 text-white rounded-3xl p-12 shadow-2xl border border-zinc-600/50 transition-all duration-300"
                >
                    <div className="flex flex-col items-center gap-6">
                        <div className="w-20 h-20 bg-white/10 rounded-2xl flex items-center justify-center">
                            <FileText className="w-10 h-10 text-white" />
                        </div>
                        <h2 className="text-4xl font-bold tracking-wide">FOLHA</h2>
                        <p className="text-white/60 text-sm">Clique para acessar</p>
                    </div>
                </motion.button>

                {/* Logo/Título - Embaixo */}
                <div className="text-center mt-12">
                    <h1 className="text-white text-2xl font-bold">Brasnile Industrial LTDA</h1>
                </div>
            </div>
        </div>
    );
}