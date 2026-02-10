import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Package, Archive, PaintBucket, Wind, Layers, Warehouse } from 'lucide-react';
import { motion } from 'framer-motion';
import MarioGame from '@/components/MarioGame';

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
    const [cliquesSecretos, setCliquesSecretos] = useState(0);
    const [mostrarJogo, setMostrarJogo] = useState(false);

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

    const handleCliqueSecreto = () => {
        setCliquesSecretos(prev => {
            const novosCliques = prev + 1;
            if (novosCliques >= 6) {
                setMostrarJogo(true);
                return 0;
            }
            return novosCliques;
        });
    };

    return (
        <div className="min-h-screen bg-background flex items-center justify-center px-4 overflow-x-hidden relative py-8">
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
                    className="absolute text-muted-foreground text-base font-mono pointer-events-none whitespace-nowrap"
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
                    <h2 className="text-foreground text-5xl font-black tracking-widest mb-1">
                        PCP
                    </h2>
                    <div className="relative w-full h-6 flex items-center justify-center">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 1.5, delay: 0.3 }}
                            className="flex gap-2 text-foreground text-sm font-light tracking-wide"
                        >
                            <span>Planejamento</span>
                            <span>e Controle de</span>
                            <span>Produção</span>
                        </motion.div>
                    </div>
                </div>

                {/* Card de Setores */}
                <div className="bg-card/50 backdrop-blur-xl rounded-2xl p-4 border border-border/50">
                    <h3 className="text-foreground text-lg font-semibold text-center mb-4">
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
                                            ? 'bg-primary/10 hover:bg-primary/20 cursor-pointer text-foreground shadow-lg hover:shadow-xl' 
                                            : 'bg-muted/30 cursor-not-allowed text-muted-foreground border border-border'
                                        }
                                    `}
                                >
                                    <div className="flex items-center gap-3.5">
                                        <div className={`
                                            w-11 h-11 rounded-lg flex items-center justify-center transition-all
                                            ${setor.ativo 
                                                ? 'bg-primary/20 text-primary' 
                                                : 'bg-muted text-muted-foreground'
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
                                            <div className="text-lg text-muted-foreground">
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
                        src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/55ba81d58_6756071f-752e-4aff-a20a-6ee2a127137a.png" 
                        alt="Lintrax ERP" 
                        className="h-32 object-contain mx-auto"
                    />
                    <p className="text-xs text-muted-foreground mt-2">© 2025 - Todos os direitos reservados</p>
                </div>
            </div>

            {/* Área secreta para cliques - canto inferior esquerdo */}
            <div 
                onClick={handleCliqueSecreto}
                className="fixed bottom-4 left-4 w-12 h-12 cursor-pointer opacity-0 hover:opacity-5 transition-opacity z-50"
                title="🎮"
            />

            {/* Jogo */}
            {mostrarJogo && <MarioGame onClose={() => setMostrarJogo(false)} />}
        </div>
    );
}