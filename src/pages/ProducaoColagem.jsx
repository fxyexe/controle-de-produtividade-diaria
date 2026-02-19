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
    return (
        <VerificarAcesso setor="colagem">
            <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-6">
                <div className="max-w-2xl w-full">
                    <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
                        <div className="w-24 h-24 bg-gradient-to-br from-blue-100 to-blue-200 rounded-full flex items-center justify-center mx-auto mb-6">
                            <FileText className="w-12 h-12 text-blue-600" />
                        </div>
                        
                        <h1 className="text-4xl font-bold text-slate-800 mb-4">
                            Controle de Cola
                        </h1>
                        
                        <div className="inline-block bg-blue-100 text-blue-800 text-sm font-semibold px-4 py-2 rounded-full mb-6">
                            Em Desenvolvimento
                        </div>
                        
                        <p className="text-lg text-slate-600 mb-6 leading-relaxed">
                            Estamos trabalhando para trazer esta funcionalidade até você. 
                            Em breve você poderá realizar o controle completo de cola diretamente por aqui.
                        </p>
                        
                        <div className="bg-slate-50 rounded-xl p-6 text-left">
                            <h3 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                                <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                                Funcionalidades Planejadas
                            </h3>
                            <ul className="space-y-2 text-slate-600">
                                <li className="flex items-start gap-2">
                                    <span className="text-blue-600 mt-1">•</span>
                                    <span>Registro de uso de cola por equipe e turno</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <span className="text-blue-600 mt-1">•</span>
                                    <span>Controle de estoque de materiais de colagem</span>
                                </li>
                                <li className="flex items-start gap-2">
                                    <span className="text-blue-600 mt-1">•</span>
                                    <span>Relatórios de consumo e produtividade</span>
                                </li>
                            </ul>
                        </div>
                        
                        <Link to={createPageUrl('AAAHome')}>
                            <Button className="mt-8 bg-blue-600 hover:bg-blue-700 text-white px-8 py-6 text-lg">
                                <ArrowLeft className="w-5 h-5 mr-2" />
                                Voltar para Controle de Produção
                            </Button>
                        </Link>
                    </div>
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