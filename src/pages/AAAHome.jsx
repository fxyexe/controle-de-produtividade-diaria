import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Package, Archive, PaintBucket, Wind, Layers, Warehouse } from 'lucide-react';
import { motion } from 'framer-motion';

const codigoLinhas = [
    'const producao = await base44.entities.FolhaProdutividade.list();',
    'if (folha.status === "finalizada") { return totalM3; }',
    'const m3 = (espessura * largura * comprimento) / 1000000;',
    'equipes.forEach(eq => { totalPecas += eq.total; });',
    'function calcularCapaRT(horasRT, m3Equipe) {',
    'return { capa: capaFinal, rt: rtFinal };',
    'await base44.entities.FolhaColagem.create({ data, itens });',
    'const turno = folha.turno === "noite" ? HORAS_NOITE : HORAS_DIA;',
    'producao.map(row => row.total || 0).reduce((a, b) => a + b, 0);',
    'const dimensao = `${espessura}x${largura}x${comprimento}`;'
];

export default function AAAHome() {
    const navigate = useNavigate();
    const [linhasCodigo, setLinhasCodigo] = useState([]);

    useEffect(() => {
        const criarLinha = () => {
            const id = Math.random();
            const texto = codigoLinhas[Math.floor(Math.random() * codigoLinhas.length)];
            const posX = Math.random() * 100;
            const duracao = 12 + Math.random() * 5;
            const delay = Math.random() * 2;
            
            setLinhasCodigo(prev => [...prev, { id, texto, posX, duracao, delay }]);
            
            setTimeout(() => {
                setLinhasCodigo(prev => prev.filter(l => l.id !== id));
            }, (duracao + delay) * 1000);
        };

        criarLinha();
        criarLinha();
        criarLinha();
        const interval = setInterval(criarLinha, 2000);
        
        return () => clearInterval(interval);
    }, []);

    const setores = [
        { nome: 'COLAGEM', icon: Package, ativo: true, rota: 'Colagem' },
        { nome: 'ACABAMENTO', icon: PaintBucket, ativo: false, rota: '' },
        { nome: 'SECADOR', icon: Wind, ativo: false, rota: '' },
        { nome: 'LAMINADORA', icon: Layers, ativo: false, rota: '' },
        { nome: 'ESTOQUE', icon: Warehouse, ativo: false, rota: '' },
    ];

    return (
        <div className="min-h-screen bg-black flex items-center justify-center px-4 overflow-x-hidden relative py-8">
            {/* Linhas de código animadas */}
            {linhasCodigo.map(linha => (
                <motion.div
                    key={linha.id}
                    initial={{ y: -100, opacity: 0 }}
                    animate={{ y: '100vh', opacity: [0, 0.4, 0.4, 0] }}
                    transition={{ 
                        duration: linha.duracao,
                        delay: linha.delay,
                        ease: 'linear'
                    }}
                    className="absolute text-white text-base font-mono pointer-events-none whitespace-nowrap"
                    style={{ 
                        left: `${linha.posX}%`,
                        opacity: 0.15
                    }}
                >
                    {linha.texto}
                </motion.div>
            ))}
            {/* Container principal */}
            <div className="w-full max-w-lg z-10">
                {/* PCP com texto animado */}
                <div className="mb-4 flex flex-col items-center justify-center">
                    <h2 className="text-white text-5xl font-black tracking-widest mb-1">
                        PCP
                    </h2>
                    <div className="relative w-full h-6 flex items-center justify-center">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 1.5, delay: 0.3 }}
                            className="flex gap-2 text-white text-sm font-light tracking-wide"
                        >
                            <span>Planejamento</span>
                            <span>e Controle de</span>
                            <span>Produção</span>
                        </motion.div>
                    </div>
                </div>

                {/* Card de Setores */}
                <div className="bg-zinc-800/50 backdrop-blur-xl rounded-2xl p-4 border border-zinc-700/50">
                    <h3 className="text-white text-lg font-semibold text-center mb-4">
                        Selecione o Setor
                    </h3>

                    <div className="space-y-2">
                        {setores.map((setor, idx) => {
                            const Icon = setor.icon;
                            return (
                                <button
                                    key={idx}
                                    onClick={() => setor.ativo && navigate(createPageUrl(setor.rota))}
                                    disabled={!setor.ativo}
                                    className={`
                                        group relative w-full p-4 rounded-lg text-left transition-all duration-300
                                        ${setor.ativo 
                                            ? 'bg-zinc-700/80 hover:bg-zinc-600/80 cursor-pointer text-white shadow-lg hover:shadow-xl' 
                                            : 'bg-zinc-800/30 cursor-not-allowed text-white/40 border border-zinc-700/30'
                                        }
                                    `}
                                >
                                    <div className="flex items-center gap-3.5">
                                        <div className={`
                                            w-11 h-11 rounded-lg flex items-center justify-center transition-all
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
                <div className="text-center mt-3">
                    <img 
                        src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d500582fd_9f385e14-2fa6-43a1-bdb7-ac24390237f6.png" 
                        alt="Lintrax ERP" 
                        className="h-32 object-contain mx-auto bg-transparent"
                        style={{ backgroundColor: 'transparent' }}
                    />
                    <p className="text-xs text-zinc-400 mt-2">© 2025 - Todos os direitos reservados</p>
                </div>
            </div>
        </div>
    );
}