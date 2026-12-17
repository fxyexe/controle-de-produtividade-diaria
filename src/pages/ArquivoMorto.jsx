import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { 
    ArrowLeft, 
    Calendar, 
    FileText, 
    Search, 
    Loader2, 
    Eye,
    Archive,
    RotateCcw,
    Trash2,
    Sparkles,
    Sun,
    Moon,
    Pencil,
    Check,
    X,
    Beaker
} from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { toast } from "sonner";

import TabelaProdutividade from "@/components/produtividade/TabelaProdutividade";
import CabecalhoFolha from "@/components/produtividade/CabecalhoFolha";
import RodapeFolha from "@/components/produtividade/RodapeFolha";
import ResumoProducaoPorEquipe from "@/components/produtividade/ResumoProducaoPorEquipe";
import ControlePedidos from "@/components/produtividade/ControlePedidos";
import FolhaColagemView from "@/components/colagem/FolhaColagemView";
import FolhaGramaturaView from "@/components/colagem/FolhaGramaturaView";
import PdfProdutividadeA4 from "@/components/produtividade/PdfProdutividadeA4";
import VerificarAcesso from "@/components/VerificarAcesso";
import PullToRefresh from "@/components/PullToRefresh";

const HORAS = ['08:00', '09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];
const EQUIPES = Array.from({ length: 14 }, (_, i) => String(i + 1).padStart(2, '0'));

export default function ArquivoMorto() {
    const [busca, setBusca] = useState('');
    const [folhaSelecionada, setFolhaSelecionada] = useState(null);
    const [folhaColagemAberta, setFolhaColagemAberta] = useState(null);
    const [folhaColaAberta, setFolhaColaAberta] = useState(null);

    const [user, setUser] = useState(null);
    // A visualização da folha em tela cheia começa depois da sidebar (que fica
    // por cima do conteúdo) e o conteúdo é reduzido para caber mais na tela.
    const [offsetSidebar, setOffsetSidebar] = useState(0);
    const [editandoData, setEditandoData] = useState(false);
    const [novaData, setNovaData] = useState('');
    const [salvandoData, setSalvandoData] = useState(false);
    const queryClient = useQueryClient();

    useEffect(() => {
        base44.auth.me().then(setUser).catch(() => setUser(null));
    }, []);

    useEffect(() => {
        const calcularOffset = () => {
            const colapsada = localStorage.getItem('sidebarColapsada') === 'true';
            const modoTablet = localStorage.getItem('modoTablet') === 'true';
            const sidebarVisivel = modoTablet || window.innerWidth >= 768;
            setOffsetSidebar(sidebarVisivel ? (colapsada ? 56 : 256) : 0);
        };
        calcularOffset();
        window.addEventListener('resize', calcularOffset);
        return () => window.removeEventListener('resize', calcularOffset);
    }, []);

    const { data: folhas = [], isLoading, refetch } = useQuery({
        queryKey: ['arquivo-morto'],
        queryFn: async () => {
            const [producao, cola] = await Promise.all([
                base44.entities.FolhaProdutividade.filter({ status: 'finalizada' }, '-data', 100),
                base44.entities.FolhaGramatura.filter({ status: 'finalizada' }, '-data', 100)
            ]);
            return [
                ...(producao || []).map((f) => ({ ...f, _tipo: 'producao' })),
                ...(cola || []).map((f) => ({ ...f, _tipo: 'cola' }))
            ];
        }
    });

    const handleRefresh = async () => {
        await refetch();
    };

    const { data: folhaColagemBase = null } = useQuery({
        queryKey: ['folha-colagem', folhaSelecionada?.id],
        queryFn: async () => {
            if (!folhaSelecionada?.id) return null;
            const resultado = await base44.entities.FolhaColagem.filter({ folha_produtividade_id: folhaSelecionada.id });
            if (resultado.length > 0) return resultado[0];
            const porDataTurno = await base44.entities.FolhaColagem.filter({ data: folhaSelecionada.data });
            const correta = porDataTurno.find(f => f.turno === folhaSelecionada.turno);
            return correta || null;
        },
        enabled: !!folhaSelecionada
    });

    // Recalcular itens da Folha Total por segmento de material por equipe,
    // escalando o M³ de cada equipe pelo valor correto salvo em totalM3Mesclado.porEquipe
    const folhaColagem = useMemo(() => {
        if (!folhaColagemBase || !folhaSelecionada?.producao || !folhaSelecionada?.equipes) return folhaColagemBase;
        
        const turnoAtual = folhaSelecionada.turno || 'dia';
        const EQUIPES_DIA_C = Array.from({ length: 14 }, (_, i) => String(i + 1).padStart(2, '0')).filter(eq => eq !== '13');
        const EQUIPES_NOITE_C = Array.from({ length: 14 }, (_, i) => String(i + 15).padStart(2, '0')).filter(eq => !['23', '24'].includes(eq));
        const equipesArray = turnoAtual === 'noite' ? EQUIPES_NOITE_C : EQUIPES_DIA_C;
        const m3PorEquipeSalvo = folhaSelecionada.totalM3Mesclado?.porEquipe || {};

        // Acumular itens agrupados por chave (espessura_dimensao_contrato)
        const itensAgrupados = {};

        equipesArray.forEach(eqNum => {
            const config = folhaSelecionada.equipes.find(e => e.numero === eqNum);
            if (!config) return;

            // Determinar material inicial: usar materialAnterior da primeira mudança se disponível
            const primeiraMudancaRow = folhaSelecionada.producao.find(row => row.mudancasEquipes && row.mudancasEquipes[eqNum]);
            const primeiraMudanca = primeiraMudancaRow?.mudancasEquipes?.[eqNum];

            let materialAtual;
            if (primeiraMudanca?.materialAnterior) {
                const ma = primeiraMudanca.materialAnterior;
                materialAtual = {
                    espessura: ma.espessura,
                    largura: parseInt(ma.dimensao?.split('x')[1]) || 0,
                    comprimento: parseInt(ma.dimensao?.split('x')[2]) || 0,
                    contrato: ma.contrato || 'S/N'
                };
            } else {
                materialAtual = {
                    espessura: config.espessura_mm,
                    largura: config.largura_mm,
                    comprimento: config.comprimento_mm,
                    contrato: config.contrato || 'S/N'
                };
            }

            // Coletar segmentos desta equipe: { material, pecas, m3_bruto }
            const segmentos = [];
            let pecas = 0;

            folhaSelecionada.producao.forEach(row => {
                const qtd = row[`equipe${eqNum}`] || 0;
                if (row.mudancasEquipes && row.mudancasEquipes[eqNum]) {
                    if (pecas > 0) {
                        const m3bruto = materialAtual.espessura && materialAtual.largura && materialAtual.comprimento
                            ? pecas * (materialAtual.espessura / 1000) * (materialAtual.largura / 1000) * (materialAtual.comprimento / 1000)
                            : 0;
                        segmentos.push({ material: { ...materialAtual }, pecas, m3bruto });
                    }
                    const mudanca = row.mudancasEquipes[eqNum];
                    materialAtual = {
                        espessura: mudanca.espessura,
                        largura: parseInt(mudanca.dimensao?.split('x')[1]) || 0,
                        comprimento: parseInt(mudanca.dimensao?.split('x')[2]) || 0,
                        contrato: mudanca.contrato || 'S/N'
                    };
                    pecas = qtd;
                } else {
                    pecas += qtd;
                }
            });
            if (pecas > 0) {
                const m3bruto = materialAtual.espessura && materialAtual.largura && materialAtual.comprimento
                    ? pecas * (materialAtual.espessura / 1000) * (materialAtual.largura / 1000) * (materialAtual.comprimento / 1000)
                    : 0;
                segmentos.push({ material: { ...materialAtual }, pecas, m3bruto });
            }

            if (segmentos.length === 0) return;

            // Total M³ bruto desta equipe (calculado pelos segmentos)
            const totalM3BrutoEquipe = segmentos.reduce((acc, s) => acc + s.m3bruto, 0);
            // M³ correto desta equipe (salvo na tabela), fallback para bruto
            const m3CorretoEquipe = m3PorEquipeSalvo[eqNum] ?? totalM3BrutoEquipe;
            // Fator de escala por equipe: corrige o material inicial errado
            const fatorEquipe = totalM3BrutoEquipe > 0 ? m3CorretoEquipe / totalM3BrutoEquipe : 1;

            // Distribuir M³ proporcional por segmento e acumular nos itens agrupados
            segmentos.forEach(seg => {
                const m3ajustado = seg.m3bruto * fatorEquipe;
                const dim = `${seg.material.largura}x${seg.material.comprimento}`;
                const chave = `${seg.material.espessura}_${dim}_${seg.material.contrato}`;
                if (!itensAgrupados[chave]) {
                    itensAgrupados[chave] = { pedido: seg.material.contrato, espessura: seg.material.espessura, dimensoes: dim, pcs: 0, m3: 0 };
                }
                itensAgrupados[chave].pcs += seg.pecas;
                itensAgrupados[chave].m3 += m3ajustado;
            });
        });

        const itens = Object.values(itensAgrupados);
        const total_m3 = folhaSelecionada.totalM3Mesclado?.total || itens.reduce((acc, i) => acc + i.m3, 0);
        return { ...folhaColagemBase, itens, total_m3 };
    }, [folhaColagemBase, folhaSelecionada]);

    const reabrirMutation = useMutation({
        mutationFn: async (id) => {
            await base44.entities.FolhaProdutividade.update(id, { status: 'em_andamento', reaberta: true });
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['arquivo-morto']);
            queryClient.invalidateQueries({ queryKey: ['folhas-hoje'] });
            setFolhaSelecionada(null);
            toast.success('Produção reaberta! Ela voltou para o Controle de Produção.');
        }
    });

    const excluirMutation = useMutation({
        mutationFn: async (id) => {
            await base44.entities.FolhaProdutividade.delete(id);
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['arquivo-morto']);
            setFolhaSelecionada(null);
            toast.success('Produção excluída com sucesso!');
        }
    });

    const excluirColaMutation = useMutation({
        mutationFn: async (id) => {
            await base44.entities.FolhaGramatura.delete(id);
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['arquivo-morto']);
            setFolhaColaAberta(null);
            toast.success('Folha do Controle de Cola excluída!');
        },
        onError: (error) => {
            console.error('Erro ao excluir folha de cola:', error);
            toast.error('Não foi possível excluir esta folha.');
        }
    });

    const processarMudancasMutation = useMutation({
        mutationFn: async () => {
            const todasFolhas = await base44.entities.FolhaProdutividade.filter({ status: 'finalizada' }, '-data', 1000);
            
            for (const folha of todasFolhas) {
                if (!folha.producao || !folha.equipes) continue;

                const producaoAtualizada = folha.producao.map(row => ({ ...row }));
                let houveAlteracao = false;

                // Para cada hora, verificar cada equipe
                EQUIPES.forEach(eq => {
                    const key = `equipe${eq}`;
                    let materialAnterior = null;

                    for (let horaIdx = 0; horaIdx < HORAS.length; horaIdx++) {
                        const row = producaoAtualizada[horaIdx];
                        const valor = row[key];

                        if (valor && !isNaN(valor) && valor > 0) {
                            const config = folha.equipes.find(e => e.numero === eq);
                            if (config?.dimensao) {
                                const materialAtual = `${config.espessura_mm}x${config.dimensao}`;

                                // Se não é a primeira hora e o material mudou
                                if (materialAnterior && materialAnterior !== materialAtual) {
                                    if (!producaoAtualizada[horaIdx].mudancasEquipes) {
                                        producaoAtualizada[horaIdx].mudancasEquipes = {};
                                    }

                                    producaoAtualizada[horaIdx].mudancasEquipes[eq] = {
                                        espessura: config.espessura_mm,
                                        dimensao: config.dimensao,
                                        qualidade: config.qualidade || '',
                                        contrato: config.contrato || ''
                                    };

                                    houveAlteracao = true;
                                }

                                materialAnterior = materialAtual;
                            }
                        }
                    }
                });

                // Salvar se houver alterações
                if (houveAlteracao) {
                    await base44.entities.FolhaProdutividade.update(folha.id, {
                        producao: producaoAtualizada
                    });
                }
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['arquivo-morto']);
            toast.success('Todas as folhas foram processadas e as mudanças de material foram detectadas!');
        }
    });

    const folhasFiltradas = folhas.filter(folha => {
        if (!busca) return true;
        const dataFormatada = format(parseISO(folha.data), 'dd/MM/yyyy');
        return dataFormatada.includes(busca);
    });

    // Agrupar por data (mais recente primeiro) e ordenar dia antes de noite dentro de cada data
    const folhasAgrupadas = useMemo(() => {
        const sorted = [...folhasFiltradas].sort((a, b) => {
            if (a.data !== b.data) return new Date(b.data) - new Date(a.data);
            const turnoOrd = { dia: 0, noite: 1 };
            return (turnoOrd[a.turno] ?? 2) - (turnoOrd[b.turno] ?? 2);
        });
        const grupos = {};
        sorted.forEach(folha => {
            if (!grupos[folha.data]) grupos[folha.data] = [];
            grupos[folha.data].push(folha);
        });
        return Object.entries(grupos);
    }, [folhasFiltradas]);

    const calcularTotalFolha = (folha) => {
        if (!folha.producao || !Array.isArray(folha.producao)) return 0;
        // Somar apenas equipes do turno correto para não pegar zeros cruzados
        const EQUIPES_DIA_CALC = Array.from({ length: 14 }, (_, i) => String(i + 1).padStart(2, '0')).filter(eq => eq !== '13');
        const EQUIPES_NOITE_CALC = Array.from({ length: 14 }, (_, i) => String(i + 15).padStart(2, '0')).filter(eq => !['23', '24'].includes(eq));
        const equipesCalc = folha.turno === 'noite' ? EQUIPES_NOITE_CALC : EQUIPES_DIA_CALC;
        let total = 0;
        folha.producao.forEach(row => {
            equipesCalc.forEach(eq => {
                const val = row[`equipe${eq}`];
                if (val && !isNaN(val)) total += val;
            });
        });
        return total;
    };

    const calcularTotalM3Folha = (folha) => {
        if (!folha.producao || !folha.equipes) return 0;
        
        const EQUIPES_DIA_CALC = Array.from({ length: 14 }, (_, i) => String(i + 1).padStart(2, '0')).filter(eq => eq !== '13');
        const EQUIPES_NOITE_CALC = Array.from({ length: 14 }, (_, i) => String(i + 15).padStart(2, '0')).filter(eq => !['23', '24'].includes(eq));
        const equipesCalc = folha.turno === 'noite' ? EQUIPES_NOITE_CALC : EQUIPES_DIA_CALC;
        
        let totalM3 = 0;
        equipesCalc.forEach(eqNum => {
            const config = folha.equipes?.find(e => e.numero === eqNum) || {};
            // Calcular por segmentos respeitando mudanças de material
            let matAtual = config;
            let pecasSeg = 0;
            let m3Equipe = 0;
            folha.producao.forEach(row => {
                const qtd = row[`equipe${eqNum}`] || 0;
                if (row.mudancasEquipes && row.mudancasEquipes[eqNum]) {
                    if (pecasSeg > 0 && matAtual?.espessura_mm && matAtual?.largura_mm && matAtual?.comprimento_mm) {
                        m3Equipe += pecasSeg * (matAtual.espessura_mm / 1000) * (matAtual.largura_mm / 1000) * (matAtual.comprimento_mm / 1000);
                    }
                    const mudanca = row.mudancasEquipes[eqNum];
                    matAtual = { espessura_mm: mudanca.espessura, largura_mm: parseInt(mudanca.dimensao?.split('x')[1]) || 0, comprimento_mm: parseInt(mudanca.dimensao?.split('x')[2]) || 0 };
                    pecasSeg = qtd;
                } else {
                    pecasSeg += qtd;
                }
            });
            if (pecasSeg > 0 && matAtual?.espessura_mm && matAtual?.largura_mm && matAtual?.comprimento_mm) {
                m3Equipe += pecasSeg * (matAtual.espessura_mm / 1000) * (matAtual.largura_mm / 1000) * (matAtual.comprimento_mm / 1000);
            }
            totalM3 += m3Equipe;
        });
        
        return totalM3;
    };

    const iniciarEdicaoData = () => {
        if (folhaSelecionada) {
            setNovaData(folhaSelecionada.data);
            setEditandoData(true);
        }
    };

    const salvarNovaData = async () => {
        if (!folhaSelecionada || !novaData) return;
        setSalvandoData(true);
        try {
            await base44.entities.FolhaProdutividade.update(folhaSelecionada.id, { data: novaData });
            const folhaAtualizada = { ...folhaSelecionada, data: novaData };
            setFolhaSelecionada(folhaAtualizada);
            queryClient.invalidateQueries(['arquivo-morto']);
            setEditandoData(false);
            toast.success('Data da folha atualizada!');
        } catch (error) {
            console.error('Erro ao atualizar data:', error);
            toast.error('Erro ao atualizar data');
        } finally {
            setSalvandoData(false);
        }
    };

    const gerarPDF = async () => {
        const elemento = document.getElementById('folha-arquivo-print');
        if (!elemento) return;
        
        toast.loading('Gerando PDF...');
        
        const container = elemento.closest('.overflow-y-auto') || elemento.parentElement;
        const originalOverflow = container.style.overflow;
        const originalMaxWidth = container.style.maxWidth;
        
        container.style.overflow = 'visible';
        container.style.maxWidth = 'none';
        
        await new Promise(resolve => setTimeout(resolve, 100));
        
        const canvas = await html2canvas(elemento, {
            scale: 1.5,
            useCORS: true,
            logging: false,
            scrollX: 0,
            scrollY: 0
        });
        
        container.style.overflow = originalOverflow;
        container.style.maxWidth = originalMaxWidth;
        
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('l', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        
        const imgWidth = pdfWidth - 10;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        
        let yPosition = 5;
        
        if (imgHeight > pdfHeight - 10) {
            let remainingHeight = imgHeight;
            let sourceY = 0;
            
            while (remainingHeight > 0) {
                const pageHeight = Math.min(pdfHeight - 10, remainingHeight);
                const sourceHeight = (pageHeight / imgHeight) * canvas.height;
                
                const pageCanvas = document.createElement('canvas');
                pageCanvas.width = canvas.width;
                pageCanvas.height = sourceHeight;
                const ctx = pageCanvas.getContext('2d');
                ctx.drawImage(canvas, 0, sourceY, canvas.width, sourceHeight, 0, 0, canvas.width, sourceHeight);
                
                const pageImg = pageCanvas.toDataURL('image/png');
                
                if (sourceY > 0) {
                    pdf.addPage();
                }
                
                pdf.addImage(pageImg, 'PNG', 5, 5, imgWidth, pageHeight);
                
                sourceY += sourceHeight;
                remainingHeight -= pageHeight;
            }
        } else {
            pdf.addImage(imgData, 'PNG', 5, 5, imgWidth, imgHeight);
        }
        
        const nomeArquivo = `producao_arquivo_${format(parseISO(folhaSelecionada.data), 'dd-MM-yyyy')}.pdf`;
        pdf.save(nomeArquivo);
        
        toast.dismiss();
        toast.success('PDF gerado com sucesso!');
    };

    return (
        <VerificarAcesso setor="colagem">
            <div className="min-h-screen bg-black">
            {/* Header */}
            <div className="bg-zinc-900/90 backdrop-blur-sm border-b border-zinc-800 sticky top-0 z-10 print:hidden shadow-sm">
                <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Link to={createPageUrl('Produtividade')}>
                            <Button variant="ghost" size="icon" className="hover:bg-slate-100">
                                <ArrowLeft className="w-5 h-5" />
                            </Button>
                        </Link>
                        <div>
                            <h1 className="text-2xl font-bold text-white flex items-center gap-3">
                                <div className="w-8 h-8 bg-gradient-to-br from-slate-600 to-slate-700 rounded-lg flex items-center justify-center">
                                    <Archive className="w-4 h-4 text-white" />
                                </div>
                                Arquivo Morto
                            </h1>
                            <p className="text-sm text-zinc-400 mt-1">
                                {folhas.length} folha(s) arquivada(s)
                            </p>
                        </div>
                        </div>
                        <Button
                            onClick={() => {
                                if (confirm('Processar todas as folhas do arquivo morto para detectar mudanças de material automaticamente?')) {
                                    processarMudancasMutation.mutate();
                                }
                            }}
                            disabled={processarMudancasMutation.isPending}
                            variant="outline"
                            className="border-purple-300 text-purple-700 hover:bg-purple-50"
                        >
                            {processarMudancasMutation.isPending ? (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                                <Sparkles className="w-4 h-4 mr-2" />
                            )}
                            Detectar Mudanças de Material
                        </Button>
                        </div>
                        </div>

            {/* Busca */}
            <div className="max-w-7xl mx-auto px-4 py-4 print:hidden">
                <div className="relative max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input
                        placeholder="Buscar por data (dd/mm/aaaa)..."
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                        className="pl-10"
                    />
                </div>
            </div>

            {/* Lista de folhas */}
            <PullToRefresh onRefresh={handleRefresh}>
                <div className="max-w-7xl mx-auto px-4 pb-8 print:hidden">
                    {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-white" />
                    </div>
                ) : folhasFiltradas.length === 0 ? (
                    <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-12 text-center">
                        <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center mx-auto mb-4">
                            <FileText className="w-8 h-8 text-zinc-400" />
                        </div>
                        <h2 className="text-lg font-semibold text-white mb-2">
                            Nenhuma folha encontrada
                        </h2>
                        <p className="text-zinc-400">
                            {busca ? 'Tente outro termo de busca' : 'Ainda não há folhas arquivadas'}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-8">
                        {folhasAgrupadas.map(([data, folhasDoDia]) => (
                            <div key={data}>
                                <div className="flex items-center gap-2 mb-3 px-1">
                                    <div className="w-1.5 h-6 bg-gradient-to-b from-amber-400 to-orange-500 rounded-full" />
                                    <h2 className="text-lg font-bold text-white capitalize">
                                        {format(parseISO(data), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
                                    </h2>
                                    <span className="text-xs text-zinc-400 bg-zinc-800 px-2 py-0.5 rounded-full">
                                        {folhasDoDia.length} folha{folhasDoDia.length > 1 ? 's' : ''}
                                    </span>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {folhasDoDia.map(folha => {
                                        if (folha._tipo === 'cola') {
                                            const isNoiteCola = folha.turno === 'noite';
                                            const lancamentos = (folha.blocos || []).reduce(
                                                (acc, bloco) => acc + (bloco.itens || []).filter((i) => i.produto).length,
                                                0
                                            );
                                            return (
                                                <Card
                                                    key={folha.id}
                                                    className="hover:shadow-lg transition-all duration-200 cursor-pointer border-l-4 border-emerald-300 border-slate-200 hover:border-emerald-400 hover:scale-[1.02]"
                                                    onClick={() => setFolhaColaAberta(folha)}
                                                >
                                                    <CardContent className="p-5">
                                                        <div className="flex items-start justify-between">
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-12 h-12 bg-gradient-to-br from-emerald-100 to-emerald-200 rounded-xl flex items-center justify-center">
                                                                    <Beaker className="w-6 h-6 text-emerald-600" />
                                                                </div>
                                                                <div>
                                                                    <div className="flex items-center gap-2">
                                                                        <p className="font-bold text-slate-800 text-lg">
                                                                            {format(parseISO(folha.data), "dd/MM/yyyy", { locale: ptBR })}
                                                                        </p>
                                                                        <span className={`inline-flex items-center gap-1 ${isNoiteCola ? 'bg-indigo-500' : 'bg-amber-500'} text-white text-[10px] font-bold px-2 py-0.5 rounded-full`}>
                                                                            {isNoiteCola ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
                                                                            {isNoiteCola ? 'Noite' : 'Dia'}
                                                                        </span>
                                                                    </div>
                                                                    <p className="text-sm text-slate-500">Controle de Cola</p>
                                                                </div>
                                                            </div>
                                                            <Button variant="ghost" size="icon" className="text-emerald-600 hover:bg-slate-100">
                                                                <Eye className="w-4 h-4" />
                                                            </Button>
                                                        </div>

                                                        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                                                            <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-lg p-3 border border-slate-200">
                                                                <p className="text-xs text-slate-500 mb-1">Lançamentos</p>
                                                                <p className="font-bold text-emerald-600 text-lg">{lancamentos}</p>
                                                            </div>
                                                            <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-lg p-3 border border-slate-200">
                                                                <p className="text-xs text-slate-500 mb-1">Responsável</p>
                                                                <p className="font-bold text-slate-700 text-sm truncate">{folha.responsavel || '—'}</p>
                                                            </div>
                                                        </div>
                                                    </CardContent>
                                                </Card>
                                            );
                                        }

                                        const isNoite = folha.turno === 'noite';
                                        const configTurno = isNoite
                                            ? { icon: Moon, cor: 'indigo', bg: 'from-indigo-100 to-indigo-200', borda: 'border-indigo-300', badge: 'bg-indigo-500', sombra: 'hover:border-indigo-400', texto: 'text-indigo-600', label: 'Noite' }
                                            : { icon: Sun, cor: 'amber', bg: 'from-amber-100 to-orange-200', borda: 'border-amber-300', badge: 'bg-amber-500', sombra: 'hover:border-amber-400', texto: 'text-amber-600', label: 'Dia' };
                                        const TurnoIcon = configTurno.icon;
                                        return (
                                        <Card 
                                            key={folha.id} 
                                            className={`hover:shadow-lg transition-all duration-200 cursor-pointer border-l-4 ${configTurno.borda} border-slate-200 ${configTurno.sombra} hover:scale-[1.02]`}
                                            onClick={() => setFolhaSelecionada(folha)}
                                        >
                                            <CardContent className="p-5">
                                                <div className="flex items-start justify-between">
                                                    <div className="flex items-center gap-3">
                                                        <div className={`w-12 h-12 bg-gradient-to-br ${configTurno.bg} rounded-xl flex items-center justify-center`}>
                                                            <Calendar className={`w-6 h-6 ${configTurno.texto}`} />
                                                        </div>
                                                        <div>
                                                            <div className="flex items-center gap-2">
                                                                <p className="font-bold text-slate-800 text-lg">
                                                                    {format(parseISO(folha.data), "dd/MM/yyyy", { locale: ptBR })}
                                                                </p>
                                                                <span className={`inline-flex items-center gap-1 ${configTurno.badge} text-white text-[10px] font-bold px-2 py-0.5 rounded-full`}>
                                                                    <TurnoIcon className="w-3 h-3" />
                                                                    {configTurno.label}
                                                                </span>
                                                            </div>
                                                            <p className="text-sm text-slate-500 capitalize">
                                                                {format(parseISO(folha.data), "EEEE", { locale: ptBR })}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <Button variant="ghost" size="icon" className={`${configTurno.texto} hover:bg-slate-100`}>
                                                        <Eye className="w-4 h-4" />
                                                    </Button>
                                                </div>

                                                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                                                    <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-lg p-3 border border-slate-200">
                                                        <p className="text-xs text-slate-500 mb-1">Total peças</p>
                                                        <p className={`font-bold ${configTurno.texto} text-lg`}>
                                                            {calcularTotalFolha(folha)}
                                                        </p>
                                                    </div>
                                                    <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-3 border border-green-200">
                                                        <p className="text-xs text-slate-500 mb-1">Total M³</p>
                                                        <p className="font-bold text-green-600 text-lg">
                                                            {calcularTotalM3Folha(folha).toFixed(3)}
                                                        </p>
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
                </div>
            </PullToRefresh>

            {/* Modal de visualização */}
            <Dialog open={!!folhaSelecionada} onOpenChange={() => setFolhaSelecionada(null)}>
                <DialogContent
                    className="max-w-none w-screen rounded-none sm:rounded-none border-0 p-3 md:p-6 overflow-y-auto"
                    style={{ left: offsetSidebar, top: 0, transform: 'none', width: `calc(100vw - ${offsetSidebar}px)`, height: '100dvh', maxWidth: `calc(100vw - ${offsetSidebar}px)`, maxHeight: '100dvh', display: 'flex', flexDirection: 'column' }}
                >
                    <DialogHeader className="print:hidden sticky top-0 z-20 bg-background -mx-3 md:-mx-6 px-3 md:px-6 pt-1 pb-3 border-b border-slate-200">
                        <DialogTitle className="flex items-center justify-between flex-wrap gap-2">
                            <span className="flex items-center gap-2 flex-wrap">
                                {editandoData && folhaSelecionada ? (
                                    <span className="flex items-center gap-2">
                                        <span className="text-sm font-normal text-slate-500">Data:</span>
                                        <input
                                            type="date"
                                            value={novaData}
                                            onChange={(e) => setNovaData(e.target.value)}
                                            className="border border-slate-300 rounded px-2 py-1 text-sm"
                                        />
                                        <Button
                                            onClick={salvarNovaData}
                                            disabled={salvandoData || !novaData}
                                            size="sm"
                                            className="bg-green-600 hover:bg-green-700 h-7"
                                        >
                                            {salvandoData ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Check className="w-3 h-3 mr-1" />}
                                            Salvar
                                        </Button>
                                        <Button
                                            onClick={() => setEditandoData(false)}
                                            disabled={salvandoData}
                                            variant="outline"
                                            size="sm"
                                            className="h-7"
                                        >
                                            <X className="w-3 h-3 mr-1" /> Cancelar
                                        </Button>
                                    </span>
                                ) : (
                                    <>
                                        Folha de {folhaSelecionada && format(parseISO(folhaSelecionada.data), "dd/MM/yyyy")}
                                        {folhaSelecionada && (
                                            <span className={`inline-flex items-center gap-1 ${folhaSelecionada.turno === 'noite' ? 'bg-indigo-500' : 'bg-amber-500'} text-white text-xs font-bold px-2 py-1 rounded-full`}>
                                                {folhaSelecionada.turno === 'noite' ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
                                                {folhaSelecionada.turno === 'noite' ? 'Noite' : 'Dia'}
                                            </span>
                                        )}
                                        {user?.role === 'admin' && folhaSelecionada && (
                                            <Button
                                                onClick={iniciarEdicaoData}
                                                variant="ghost"
                                                size="sm"
                                                className="h-7 text-blue-600 hover:bg-blue-50"
                                                title="Editar data da folha"
                                            >
                                                <Pencil className="w-3 h-3" />
                                            </Button>
                                        )}
                                    </>
                                )}
                            </span>
                            <div className="flex gap-2">
                                <Button onClick={gerarPDF} variant="outline" size="sm">
                                    <FileText className="w-4 h-4 mr-2" />
                                    Gerar PDF
                                </Button>
                                {folhaColagem && (
                                    <Button 
                                        onClick={() => setFolhaColagemAberta(folhaColagem)} 
                                        variant="outline" 
                                        size="sm"
                                        className="border-green-300 text-green-700 hover:bg-green-50"
                                    >
                                        <FileText className="w-4 h-4 mr-2" />
                                        Folha Total
                                    </Button>
                                )}
                                {user?.role === 'admin' && (
                                    <>
                                        <Button 
                                            onClick={() => {
                                                if (confirm('Reabrir esta produção? Ela voltará para a lista de folhas em andamento.')) {
                                                    reabrirMutation.mutate(folhaSelecionada.id);
                                                }
                                            }}
                                            variant="outline" 
                                            size="sm"
                                            className="border-green-300 text-green-700 hover:bg-green-50"
                                            disabled={reabrirMutation.isPending}
                                        >
                                            {reabrirMutation.isPending ? (
                                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            ) : (
                                                <RotateCcw className="w-4 h-4 mr-2" />
                                            )}
                                            Reabrir Produção
                                        </Button>
                                    </>
                                )}
                                <Button 
                                    onClick={() => {
                                        const usuarioLogado = JSON.parse(localStorage.getItem('usuarioLogado') || '{}');
                                        const isAdmin = user?.role === 'admin' || usuarioLogado?.tipo === 'admin';
                                        if (!isAdmin) {
                                            toast.error('Exclusivo para o administrador do sistema.');
                                            return;
                                        }
                                        if (confirm('ATENÇÃO: Excluir esta produção permanentemente? Esta ação não pode ser desfeita!')) {
                                            excluirMutation.mutate(folhaSelecionada.id);
                                        }
                                    }}
                                    variant="outline" 
                                    size="sm"
                                    className="border-red-300 text-red-700 hover:bg-red-50"
                                    disabled={excluirMutation.isPending}
                                >
                                    {excluirMutation.isPending ? (
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    ) : (
                                        <Trash2 className="w-4 h-4 mr-2" />
                                    )}
                                    Excluir
                                </Button>
                            </div>
                        </DialogTitle>
                    </DialogHeader>
                    
                    {folhaSelecionada && (
                        <div className="mt-4">
                            {user?.role !== 'admin' && (
                                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4 print:hidden">
                                    <p className="text-sm text-amber-800">
                                        📋 Esta folha está fechada. Apenas administradores podem editar folhas arquivadas.
                                    </p>
                                </div>
                            )}

                            <div style={{ zoom: 0.82 }}>
                            <div id="folha-arquivo-print">
                                <CabecalhoFolha data={folhaSelecionada.data} descricao={folhaSelecionada.descricao}>
                                    <PdfProdutividadeA4 folha={folhaSelecionada} />
                                </CabecalhoFolha>

                                <div className="bg-white border border-slate-200 rounded-lg p-4 overflow-x-auto">
                                    <TabelaProdutividade
                                        producao={folhaSelecionada.producao || []}
                                        equipes={folhaSelecionada.equipes || []}
                                        onUpdateProducao={() => {}}
                                        onUpdateEquipe={() => {}}
                                        readOnly={user?.role !== 'admin'}
                                        totalM3Fixo={folhaSelecionada.totalM3Mesclado}
                                    />
                                </div>

                                <ResumoProducaoPorEquipe producao={folhaSelecionada.producao || []} equipes={folhaSelecionada.equipes || []} />

                                <ControlePedidos 
                                    pedidos={folhaSelecionada.pedidos || []}
                                    onUpdatePedidos={() => {}}
                                    producao={folhaSelecionada.producao || []}
                                    equipes={folhaSelecionada.equipes || []}
                                    dataFolha={folhaSelecionada.data}
                                />
                                </div>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Dialog Controle de Cola (gramatura) */}
            <Dialog open={!!folhaColaAberta} onOpenChange={() => setFolhaColaAberta(null)}>
                <DialogContent
                    className="max-w-none w-screen rounded-none sm:rounded-none border-0 p-3 md:p-6 overflow-y-auto"
                    style={{ left: offsetSidebar, top: 0, transform: 'none', width: `calc(100vw - ${offsetSidebar}px)`, height: '100dvh', maxWidth: `calc(100vw - ${offsetSidebar}px)`, maxHeight: '100dvh', display: 'flex', flexDirection: 'column' }}
                >
                    <DialogHeader className="sticky top-0 z-20 bg-background -mx-3 md:-mx-6 px-3 md:px-6 pt-1 pb-3 border-b border-slate-200">
                        <DialogTitle className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="flex items-center gap-2 flex-wrap">
                                Controle de Cola — {folhaColaAberta && format(parseISO(folhaColaAberta.data), "dd/MM/yyyy")}
                                {folhaColaAberta && (
                                    <span className={`inline-flex items-center gap-1 ${folhaColaAberta.turno === 'noite' ? 'bg-indigo-500' : 'bg-amber-500'} text-white text-xs font-bold px-2 py-1 rounded-full`}>
                                        {folhaColaAberta.turno === 'noite' ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
                                        {folhaColaAberta.turno === 'noite' ? 'Noite' : 'Dia'}
                                    </span>
                                )}
                            </span>
                            {folhaColaAberta && (user?.role === 'admin' || JSON.parse(localStorage.getItem('usuarioLogado') || '{}')?.tipo === 'admin') && (
                                <Button
                                    onClick={() => {
                                        if (confirm('ATENÇÃO: Excluir esta folha do Controle de Cola permanentemente? Esta ação não pode ser desfeita!')) {
                                            excluirColaMutation.mutate(folhaColaAberta.id);
                                        }
                                    }}
                                    variant="outline"
                                    size="sm"
                                    className="border-red-300 text-red-700 hover:bg-red-50"
                                    disabled={excluirColaMutation.isPending}
                                >
                                    {excluirColaMutation.isPending ? (
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    ) : (
                                        <Trash2 className="w-4 h-4 mr-2" />
                                    )}
                                    Excluir Folha
                                </Button>
                            )}
                        </DialogTitle>
                    </DialogHeader>
                    {folhaColaAberta && (
                        <div style={{ zoom: 0.82 }}>
                            <FolhaGramaturaView folha={folhaColaAberta} />
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Dialog Folha de Colagem */}
            <Dialog open={!!folhaColagemAberta} onOpenChange={() => setFolhaColagemAberta(null)}>
                <DialogContent className="max-w-[95vw] max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>
                            Folha de Colagem - {folhaColagemAberta && format(parseISO(folhaColagemAberta.data), "dd/MM/yyyy")}
                        </DialogTitle>
                    </DialogHeader>
                    {folhaColagemAberta && <FolhaColagemView folha={folhaColagemAberta} />}
                </DialogContent>
            </Dialog>

            <style>{`
                @media print {
                    @page { size: A4 landscape; margin: 10mm; }
                    .print\\:hidden { display: none !important; }
                    body { background: white; }
                    table { font-size: 10px; }
                }
            `}</style>
            </div>
        </VerificarAcesso>
    );
}