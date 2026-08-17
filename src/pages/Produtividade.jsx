import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Package, Archive, PaintBucket, Wind, Layers, Warehouse } from 'lucide-react';
import { motion } from 'framer-motion';
import MarioGame from '@/components/MarioGame';
import PreviewBotaoPublicar from '@/components/PreviewBotaoPublicar';
import { base44 } from '@/api/base44Client';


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

export default function Produtividade() {
    const navigate = useNavigate();
    const [linhasCodigo, setLinhasCodigo] = useState([]);
    const [cliquesSecretos, setCliquesSecretos] = useState(0);
    const [mostrarJogo, setMostrarJogo] = useState(false);
    const [gifUrl, setGifUrl] = useState('');
    const [isAdmin, setIsAdmin] = useState(false);

    useEffect(() => {
        const u = localStorage.getItem('usuarioLogado');
        if (u) {
            const parsed = JSON.parse(u);
            setIsAdmin(parsed?.tipo === 'admin');
        }
    }, []);

    useEffect(() => {
        const carregarGif = async () => {
            try {
                const configs = await base44.entities.ConfigSistema.list();
                if (configs.length > 0 && configs[0].gifUrl) {
                    setGifUrl(configs[0].gifUrl);
                } else {
                    setGifUrl('');
                }
            } catch {
                setGifUrl('');
            }
        };
        carregarGif();
    }, []);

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
        <div className="min-h-screen flex items-center justify-center px-4 overflow-x-hidden relative py-8 pb-16 bg-slate-900">
            {/* Fundo GIF */}
            {gifUrl && (
                <div className="absolute inset-0 z-0">
                    <img 
                        src={gifUrl}
                        alt="Background"
                        className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
                </div>
            )}

            {/* Container principal - tudo centralizado verticalmente */}
            <div className="w-full flex flex-col items-center justify-center z-10">
                {/* PCP com texto animado */}
                <div className="mb-4 flex flex-col items-center justify-center">
                    <h2 className="text-white text-8xl font-black tracking-widest mb-2">
                        PCP
                    </h2>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 1.5, delay: 0.3 }}
                        className="text-white text-xl font-light tracking-wide"
                    >
                        Planejamento e Controle de Produção
                    </motion.div>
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

            {/* Preview do botão Publicar (admin) */}
            {isAdmin && (
                <div className="fixed top-4 right-4 z-50 bg-white/95 backdrop-blur-sm border border-white/40 rounded-xl shadow-2xl p-3 w-64">
                    <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mb-2">Preview — Botão Publicar</p>
                    <PreviewBotaoPublicar />
                </div>
            )}

            {/* Rodapé com Política de Privacidade */}
            <div className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-center gap-4 py-3 bg-black/40 backdrop-blur-sm">
                <span className="text-white/50 text-xs">© 2026 Brasnile Industrial LTDA</span>
                <span className="text-white/30 text-xs">|</span>
                <a 
                    href="/PoliticaDePrivacidade"
                    className="text-white/70 hover:text-white text-xs underline transition-colors"
                >
                    Política de Privacidade
                </a>
                <span className="text-white/30 text-xs">|</span>
                <a 
                    href="mailto:ruanribeiro994@gmail.com"
                    className="text-white/70 hover:text-white text-xs underline transition-colors"
                >
                    Contato
                </a>
            </div>
        </div>
    );
}