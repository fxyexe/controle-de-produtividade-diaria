import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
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
    Archive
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

import TabelaProdutividade from "@/components/produtividade/TabelaProdutividade";
import CabecalhoFolha from "@/components/produtividade/CabecalhoFolha";
import RodapeFolha from "@/components/produtividade/RodapeFolha";

export default function ArquivoMorto() {
    const [busca, setBusca] = useState('');
    const [folhaSelecionada, setFolhaSelecionada] = useState(null);

    const { data: folhas = [], isLoading } = useQuery({
        queryKey: ['arquivo-morto'],
        queryFn: () => base44.entities.FolhaProdutividade.list('-data', 100)
    });

    const folhasFiltradas = folhas.filter(folha => {
        if (!busca) return true;
        const dataFormatada = format(parseISO(folha.data), 'dd/MM/yyyy');
        return dataFormatada.includes(busca) || 
               (folha.dimensoes && folha.dimensoes.toLowerCase().includes(busca.toLowerCase()));
    });

    const calcularTotalFolha = (producao) => {
        if (!producao || !Array.isArray(producao)) return 0;
        return producao.reduce((acc, row) => acc + (row.total || 0), 0);
    };

    const handleImprimir = () => {
        window.print();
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
                </div>
            </div>

            {/* Busca */}
            <div className="max-w-7xl mx-auto px-4 py-4 print:hidden">
                <div className="relative max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input
                        placeholder="Buscar por data (dd/mm/aaaa) ou dimensões..."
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
                                    
                                    {folha.dimensoes && (
                                        <div className="mt-3 px-3 py-2 bg-slate-50 rounded-md">
                                            <p className="text-xs text-slate-500">Dimensões:</p>
                                            <p className="text-sm text-slate-700 truncate">{folha.dimensoes}</p>
                                        </div>
                                    )}
                                    
                                    <div className="mt-3 flex items-center justify-between text-sm">
                                        <span className="text-slate-500">Total produzido:</span>
                                        <span className="font-bold text-blue-600">
                                            {calcularTotalFolha(folha.producao)}
                                        </span>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </div>

            {/* Modal de visualização */}
            <Dialog open={!!folhaSelecionada} onOpenChange={() => setFolhaSelecionada(null)}>
                <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader className="print:hidden">
                        <DialogTitle className="flex items-center justify-between">
                            <span>
                                Folha de {folhaSelecionada && format(parseISO(folhaSelecionada.data), "dd/MM/yyyy")}
                            </span>
                            <Button onClick={handleImprimir} variant="outline" size="sm">
                                <Printer className="w-4 h-4 mr-2" />
                                Imprimir
                            </Button>
                        </DialogTitle>
                    </DialogHeader>
                    
                    {folhaSelecionada && (
                        <div className="mt-4">
                            <CabecalhoFolha
                                data={folhaSelecionada.data}
                                dimensoes={folhaSelecionada.dimensoes}
                                onUpdateDimensoes={() => {}}
                                readOnly
                            />
                            
                            <div className="bg-white border border-slate-200 rounded-lg p-4 overflow-hidden">
                                <TabelaProdutividade
                                    producao={folhaSelecionada.producao || []}
                                    onUpdateProducao={() => {}}
                                    readOnly
                                />
                            </div>

                            <RodapeFolha
                                capa={folhaSelecionada.capa}
                                retalho={folhaSelecionada.retalho}
                                observacoes={folhaSelecionada.observacoes}
                                onUpdate={() => {}}
                                readOnly
                            />
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}