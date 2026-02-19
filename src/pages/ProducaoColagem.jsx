import React from 'react';
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2, FileText } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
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
                </div>
            </div>
        </VerificarAcesso>
    );
}