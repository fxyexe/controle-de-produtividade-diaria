import React, { useState, useEffect } from 'react';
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
    Printer,
    Archive,
    RotateCcw,
    Trash2,
    Sparkles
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
import FolhaColagemView from "@/components/colagem/FolhaColagemView";

const HORAS = ['08:00', '09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];
const EQUIPES = Array.from({ length: 14 }, (_, i) => String(i + 1).padStart(2, '0'));

export default function ArquivoMorto() {
    const [busca, setBusca] = useState('');
    const [folhaSelecionada, setFolhaSelecionada] = useState(null);
    const [folhaColagemAberta, setFolhaColagemAberta] = useState(null);

    const [user, setUser] = useState(null);
    const queryClient = useQueryClient();

    useEffect(() => {
        base44.auth.me().then(setUser).catch(() => setUser(null));
    }, []);

    const { data: folhas = [], isLoading } = useQuery({
        queryKey: ['arquivo-morto'],
        queryFn: () => base44.entities.FolhaProdutividade.filter({ status: 'finalizada' }, '-data', 100)
    });

    const { data: folhaColagem = null } = useQuery({
        queryKey: ['folha-colagem', folhaSelecionada?.data],
        queryFn: async () => {
            if (!folhaSelecionada?.data) return null;
            const folhas = await base44.entities.FolhaColagem.filter({ data: folhaSelecionada.data }, '-created_date', 1);
            return folhas[0] || null;
        },
        enabled: !!folhaSelecionada
    });

    const reabrirMutation = useMutation({
        mutationFn: async (id) => {
            await base44.entities.FolhaProdutividade.update(id, { status: 'em_andamento' });
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['arquivo-morto']);
            setFolhaSelecionada(null);
            toast.success('Produção reaberta com sucesso!');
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

    const marcarMudancaDia15 = async () => {
        const folhasDia15 = await base44.entities.FolhaProdutividade.filter({ data: '2024-12-15', status: 'finalizada' }, '-created_date', 10);
        
        for (const folha of folhasDia15) {
            if (!folha.producao) continue;
            
            const producaoAtualizada = folha.producao.map(row => ({ ...row }));
            const horaIdx = HORAS.indexOf('12:00');
            
            if (horaIdx !== -1) {
                if (!producaoAtualizada[horaIdx].mudancasEquipes) {
                    producaoAtualizada[horaIdx].mudancasEquipes = {};
                }
                
                producaoAtualizada[horaIdx].mudancasEquipes['09'] = {
                    espessura: 18,
                    dimensao: '18x1220x2440',
                    qualidade: '',
                    contrato: ''
                };
                
                producaoAtualizada[horaIdx].mudancasEquipes['10'] = {
                    espessura: 18,
                    dimensao: '18x1220x2440',
                    qualidade: '',
                    contrato: ''
                };
                
                await base44.entities.FolhaProdutividade.update(folha.id, {
                    producao: producaoAtualizada
                });
            }
        }
        
        queryClient.invalidateQueries(['arquivo-morto']);
        toast.success('Mudança de material marcada para o dia 15/12!');
    };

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

    const calcularTotalFolha = (producao) => {
        if (!producao || !Array.isArray(producao)) return 0;
        return producao.reduce((acc, row) => acc + (row.total || 0), 0);
    };

    const calcularTotalM3Folha = (folha) => {
        if (folha.totalM3Mesclado?.total) return folha.totalM3Mesclado.total;
        
        if (!folha.producao || !folha.equipes) return 0;
        
        let totalM3 = 0;
        EQUIPES.forEach(eqNum => {
            const config = folha.equipes?.find(e => e.numero === eqNum) || {};
            const totalPecas = folha.producao.reduce((acc, row) => {
                const val = row[`equipe${eqNum}`];
                return acc + (val && !isNaN(val) ? val : 0);
            }, 0);
            
            if (config.espessura_mm && config.largura_mm && config.comprimento_mm && totalPecas) {
                const m3 = totalPecas * (config.espessura_mm / 1000) * (config.largura_mm / 1000) * (config.comprimento_mm / 1000);
                totalM3 += m3;
            }
        });
        
        return totalM3;
    };

    const handleImprimir = () => {
        window.print();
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
        <div className="min-h-screen bg-slate-50">
            {/* Header */}
            <div className="bg-white border-b border-slate-200 sticky top-0 z-10 print:hidden">
                <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Link to={createPageUrl('Produtividade')}>
                            <Button variant="ghost" size="icon">
                                <ArrowLeft className="w-5 h-5" />
                            </Button>
                        </Link>
                        <div>
                            <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                                <Archive className="w-5 h-5 text-slate-600" />
                                Arquivo Morto
                            </h1>
                            <p className="text-sm text-slate-500">
                                {folhas.length} folha(s) arquivada(s)
                            </p>
                        </div>
                        </div>
                        <div className="flex gap-2">
                            <Button
                                onClick={() => {
                                    if (confirm('Marcar mudança de material no dia 15/12 às 12:00 (equipes 9 e 10 para 18x1220x2440)?')) {
                                        marcarMudancaDia15();
                                    }
                                }}
                                variant="outline"
                                className="border-orange-300 text-orange-700 hover:bg-orange-50"
                            >
                                <Sparkles className="w-4 h-4 mr-2" />
                                Marcar Dia 15/12
                            </Button>
                            <Button
                                onClick={() => {
                                    if (confirm('Processar todas as folhas do arquivo morto para detectar mudanças de material?')) {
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
            <div className="max-w-7xl mx-auto px-4 pb-8 print:hidden">
                {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                    </div>
                ) : folhasFiltradas.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
                        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <FileText className="w-8 h-8 text-slate-400" />
                        </div>
                        <h2 className="text-lg font-semibold text-slate-800 mb-2">
                            Nenhuma folha encontrada
                        </h2>
                        <p className="text-slate-500">
                            {busca ? 'Tente outro termo de busca' : 'Ainda não há folhas arquivadas'}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {folhasFiltradas.map(folha => (
                            <Card 
                                key={folha.id} 
                                className="hover:shadow-md transition-shadow cursor-pointer"
                                onClick={() => setFolhaSelecionada(folha)}
                            >
                                <CardContent className="p-4">
                                    <div className="flex items-start justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                                                <Calendar className="w-5 h-5 text-blue-600" />
                                            </div>
                                            <div>
                                                <p className="font-semibold text-slate-800">
                                                    {format(parseISO(folha.data), "dd/MM/yyyy", { locale: ptBR })}
                                                </p>
                                                <p className="text-sm text-slate-500">
                                                    {format(parseISO(folha.data), "EEEE", { locale: ptBR })}
                                                </p>
                                            </div>
                                        </div>
                                        <Button variant="ghost" size="icon">
                                            <Eye className="w-4 h-4" />
                                        </Button>
                                    </div>
                                    
                                    <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                                        <div className="bg-slate-50 rounded-md p-2">
                                            <span className="text-slate-500">Total peças:</span>
                                            <span className="font-bold text-blue-600 ml-2">
                                                {calcularTotalFolha(folha.producao)}
                                            </span>
                                        </div>
                                        <div className="bg-green-50 rounded-md p-2">
                                            <span className="text-slate-500">Total M³:</span>
                                            <span className="font-bold text-green-600 ml-2">
                                                {calcularTotalM3Folha(folha).toFixed(3)}
                                            </span>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </div>

            {/* Modal de visualização */}
            <Dialog open={!!folhaSelecionada} onOpenChange={() => setFolhaSelecionada(null)}>
                <DialogContent className="max-w-[95vw] max-h-[90vh] overflow-y-auto">
                    <DialogHeader className="print:hidden">
                        <DialogTitle className="flex items-center justify-between">
                            <span>
                                Folha de {folhaSelecionada && format(parseISO(folhaSelecionada.data), "dd/MM/yyyy")}
                            </span>
                            <div className="flex gap-2">
                                <Button onClick={handleImprimir} variant="outline" size="sm">
                                    <Printer className="w-4 h-4 mr-2" />
                                    Imprimir
                                </Button>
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
                                        <Button 
                                            onClick={() => {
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
                                    </>
                                )}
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

                            <div id="folha-arquivo-print">
                                <CabecalhoFolha data={folhaSelecionada.data} descricao={folhaSelecionada.descricao} />

                                <div className="bg-white border border-slate-200 rounded-lg p-4 overflow-hidden">
                                    <TabelaProdutividade
                                        producao={folhaSelecionada.producao || []}
                                        equipes={folhaSelecionada.equipes || []}
                                        onUpdateProducao={() => {}}
                                        onUpdateEquipe={() => {}}
                                        readOnly={user?.role !== 'admin'}
                                        totalM3Fixo={folhaSelecionada.totalM3Mesclado}
                                    />
                                </div>
                            </div>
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
    );
}