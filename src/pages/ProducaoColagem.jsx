import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
    ArrowLeft, 
    Search, 
    Loader2, 
    Eye,
    Printer,
    FileText,
    Calendar,
    Trash2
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
import { Card, CardContent } from "@/components/ui/card";
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { toast } from "sonner";

import FolhaColagemView from "@/components/colagem/FolhaColagemView";
import PullToRefresh from "@/components/PullToRefresh";
import VerificarAcesso from "@/components/VerificarAcesso";

export default function ProducaoColagem() {
    const [busca, setBusca] = useState('');
    const [folhaSelecionada, setFolhaSelecionada] = useState(null);
    const [user, setUser] = useState(null);
    const queryClient = useQueryClient();

    useEffect(() => {
        base44.auth.me().then(setUser).catch(() => setUser(null));
    }, []);

    const { data: folhas = [], isLoading, refetch } = useQuery({
        queryKey: ['folhas-colagem'],
        queryFn: () => base44.entities.FolhaColagem.list('-data', 100)
    });

    const handleRefresh = async () => {
        await refetch();
    };

    const excluirMutation = useMutation({
        mutationFn: async (id) => {
            await base44.entities.FolhaColagem.delete(id);
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['folhas-colagem']);
            setFolhaSelecionada(null);
            toast.success('Folha de colagem excluída!');
        }
    });

    const folhasFiltradas = folhas.filter(folha => {
        if (!busca) return true;
        const dataFormatada = format(parseISO(folha.data), 'dd/MM/yyyy');
        return dataFormatada.includes(busca);
    });

    const gerarPDF = async () => {
        const elemento = document.getElementById('folha-colagem-print');
        if (!elemento) return;
        
        toast.loading('Gerando PDF...');
        
        await new Promise(resolve => setTimeout(resolve, 100));
        
        const canvas = await html2canvas(elemento, {
            scale: 2,
            useCORS: true,
            logging: false
        });
        
        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        
        const imgWidth = pdfWidth - 20;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        
        pdf.addImage(imgData, 'PNG', 10, 10, imgWidth, imgHeight);
        
        const nomeArquivo = `colagem_${format(parseISO(folhaSelecionada.data), 'dd-MM-yyyy')}.pdf`;
        pdf.save(nomeArquivo);
        
        toast.dismiss();
        toast.success('PDF gerado com sucesso!');
    };

    return (
        <VerificarAcesso setor="colagem">
            <div className="min-h-screen bg-slate-50">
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
                                <div className="w-8 h-8 bg-gradient-to-br from-green-600 to-green-700 rounded-lg flex items-center justify-center">
                                    <FileText className="w-4 h-4 text-white" />
                                </div>
                                Produção da Colagem
                            </h1>
                            <p className="text-sm text-zinc-400 mt-1">
                                {folhas.length} folha(s) de colagem
                            </p>
                        </div>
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
                            {busca ? 'Tente outro termo de busca' : 'Ainda não há folhas de colagem'}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {folhasFiltradas.map(folha => (
                            <Card 
                                key={folha.id} 
                                className="hover:shadow-lg transition-all duration-200 cursor-pointer border-slate-200 hover:border-green-300 hover:scale-[1.02]"
                                onClick={() => setFolhaSelecionada(folha)}
                            >
                                <CardContent className="p-5">
                                    <div className="flex items-start justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="w-12 h-12 bg-gradient-to-br from-green-100 to-green-200 rounded-xl flex items-center justify-center">
                                                <Calendar className="w-6 h-6 text-green-600" />
                                            </div>
                                            <div>
                                                <p className="font-bold text-slate-800 text-lg">
                                                    {format(parseISO(folha.data), "dd/MM/yyyy", { locale: ptBR })}
                                                </p>
                                                <p className="text-sm text-slate-500 capitalize">
                                                    Turno: {folha.turno}
                                                </p>
                                            </div>
                                        </div>
                                        <Button variant="ghost" size="icon" className="text-green-600 hover:bg-green-50">
                                            <Eye className="w-4 h-4" />
                                        </Button>
                                    </div>
                                    
                                    <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                                        <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-lg p-3 border border-slate-200">
                                            <p className="text-xs text-slate-500 mb-1">Itens</p>
                                            <p className="font-bold text-blue-600 text-lg">
                                                {folha.itens?.length || 0}
                                            </p>
                                        </div>
                                        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-3 border border-green-200">
                                            <p className="text-xs text-slate-500 mb-1">Total M³</p>
                                            <p className="font-bold text-green-600 text-lg">
                                                {folha.total_m3?.toFixed(3) || '0.000'}
                                            </p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
                </div>
            </PullToRefresh>

            {/* Modal de visualização */}
            <Dialog open={!!folhaSelecionada} onOpenChange={() => setFolhaSelecionada(null)}>
                <DialogContent className="max-w-[95vw] max-h-[90vh] overflow-y-auto">
                    <DialogHeader className="print:hidden">
                        <DialogTitle className="flex items-center justify-between">
                            <span>
                                Folha de Colagem - {folhaSelecionada && format(parseISO(folhaSelecionada.data), "dd/MM/yyyy")}
                            </span>
                            <div className="flex gap-2">
                                <Button onClick={() => window.print()} variant="outline" size="sm">
                                    <Printer className="w-4 h-4 mr-2" />
                                    Imprimir
                                </Button>
                                <Button onClick={gerarPDF} variant="outline" size="sm">
                                    <FileText className="w-4 h-4 mr-2" />
                                    Gerar PDF
                                </Button>
                                {user?.role === 'admin' && (
                                    <Button 
                                        onClick={() => {
                                            if (confirm('ATENÇÃO: Excluir esta folha de colagem permanentemente? Esta ação não pode ser desfeita!')) {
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
                                )}
                            </div>
                        </DialogTitle>
                    </DialogHeader>
                    
                    {folhaSelecionada && <FolhaColagemView folha={folhaSelecionada} />}
                </DialogContent>
            </Dialog>

            <style>{`
                @media print {
                    @page { size: A4 portrait; margin: 10mm; }
                    .print\\:hidden { display: none !important; }
                    body { background: white; }
                }
            `}</style>
            </div>
        </VerificarAcesso>
    );
}