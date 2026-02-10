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
        <div className="min-h-screen flex items-center justify-center px-4 overflow-x-hidden relative py-8">
            {/* Video de fundo */}
            <div className="absolute inset-0 z-0">
                <img 
                    src="https://s7.ezgif.com/tmp/ezgif-73ba1caf840340f1.gif"
                    alt="Background"
                    className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            </div>
            
            {/* Container principal */}
            <div className="w-full max-w-lg z-10">
                {/* PCP com texto animado */}
                <div className="mb-6 flex flex-col items-center justify-center">
                    <h2 className="text-white text-[15rem] font-black tracking-widest mb-4">
                        PCP
                    </h2>
                    <div className="relative w-full flex items-center justify-center">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 1.5, delay: 0.3 }}
                            className="flex gap-3 text-white text-[4rem] font-light tracking-wide"
                        >
                            <span>Planejamento</span>
                            <span>e Controle de</span>
                            <span>Produção</span>
                        </motion.div>
                    </div>
                </div>

                {/* Certificações */}
                <div className="text-center mt-12">
                    <img 
                        src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/a6a035564_download.png" 
                        alt="Certificações" 
                        className="h-20 object-contain mx-auto"
                        style={{ filter: 'invert(1) brightness(1.2)' }}
                    />
                </div>

                {/* Logo/Título - Embaixo */}
                <div className="text-center mt-16">
                    <img 
                        src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/42486576f_download1.png" 
                        alt="Brasnile Industrial Ltda" 
                        className="h-32 object-contain mx-auto"
                    />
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