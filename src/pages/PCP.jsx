import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { base44 } from '@/api/base44Client';
import DashboardM3 from '@/components/produtividade/DashboardM3';
import PainelProducaoTornos from '@/components/produtividade/PainelProducaoTornos';
import PainelSecadorQualidade from '@/components/secador/PainelSecadorQualidade';

export default function PCP() {
    const [gifUrl, setGifUrl] = useState('');

    useEffect(() => {
        const carregarGif = async () => {
            try {
                const configs = await base44.entities.ConfigSistema.list();
                const comGif = configs.find(c => c.gifUrl);
                if (comGif) {
                    setGifUrl(comGif.gifUrl);
                }
            } catch {
                setGifUrl('');
            }
        };
        carregarGif();
    }, []);

    return (
        <div className="min-h-screen relative overflow-x-hidden bg-slate-950 py-6 pb-16">
            {/* Fundo GIF */}
            {gifUrl && (
                <div className="absolute inset-0 z-0">
                    <img src={gifUrl} alt="Background" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" />
                </div>
            )}
            {/* Gradient overlay extra */}
            <div className="absolute inset-0 z-0 bg-gradient-to-br from-slate-950/80 via-slate-900/70 to-indigo-950/60" />

            <div className="relative z-10 w-full max-w-7xl mx-auto px-4">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="text-center mb-6"
                >
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 mb-3">
                        <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                        <span className="text-[11px] text-white/60 font-semibold tracking-widest uppercase">Painel em tempo real</span>
                    </div>
                    <h1 className="text-5xl md:text-6xl font-black text-white tracking-tight bg-gradient-to-r from-cyan-300 via-blue-400 to-indigo-400 bg-clip-text text-transparent">
                        PCP — Central de Produção
                    </h1>
                    <p className="text-white/50 text-sm mt-2 font-light tracking-wide">
                        Planejamento e Controle de Produção • Visão integrada Colagem • Laminadora • Secador
                    </p>
                </motion.div>

                {/* Grid de painéis */}
                <div className="space-y-6">
                    {/* Colagem */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.1 }}
                    >
                        <DashboardM3 />
                    </motion.div>

                    {/* Laminadora */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                        className="w-full max-w-5xl mx-auto"
                    >
                        <PainelProducaoTornos />
                    </motion.div>

                    {/* Secador */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.3 }}
                        className="w-full max-w-5xl mx-auto bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4 shadow-lg"
                    >
                        <PainelSecadorQualidade />
                    </motion.div>
                </div>
            </div>
        </div>
    );
}