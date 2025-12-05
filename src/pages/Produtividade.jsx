import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Plus, Printer, Save, Archive, Loader2, CheckCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format } from "date-fns";
import { toast } from "sonner";

import TabelaProdutividade from "@/components/produtividade/TabelaProdutividade";
import CabecalhoFolha from "@/components/produtividade/CabecalhoFolha";
import RodapeFolha from "@/components/produtividade/RodapeFolha";

const HORAS = ['08:00', '09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];
const EQUIPES_NUMS = Array.from({ length: 14 }, (_, i) => String(i + 1).padStart(2, '0'));

const criarProducaoVazia = () => {
    return HORAS.map(hora => ({
        hora,
        equipe01: null, equipe02: null, equipe03: null, equipe04: null,
        equipe05: null, equipe06: null, equipe07: null, equipe08: null,
        equipe09: null, equipe10: null, equipe11: null, equipe12: null,
        equipe13: null, equipe14: null, total: 0
    }));
};

const criarEquipesVazias = () => {
    return EQUIPES_NUMS.map(num => ({
        numero: num,
        dimensao: '',
        espessura_mm: 0,
        largura_mm: 0,
        comprimento_mm: 0
    }));
};

export default function Produtividade() {
    const queryClient = useQueryClient();
    const printRef = useRef();
    
    const [folhaAtual, setFolhaAtual] = useState(null);
    const [producao, setProducao] = useState(criarProducaoVazia());
    const [equipes, setEquipes] = useState(criarEquipesVazias());
    const [capa, setCapa] = useState('');
    const [retalho, setRetalho] = useState('');
    const [observacoes, setObservacoes] = useState('');
    const [hasChanges, setHasChanges] = useState(false);

    // Buscar folha do dia atual
    const hoje = format(new Date(), 'yyyy-MM-dd');
    
    const { data: folhaHoje, isLoading } = useQuery({
        queryKey: ['folha-hoje', hoje],
        queryFn: async () => {
            const folhas = await base44.entities.FolhaProdutividade.filter({ data: hoje });
            return folhas.length > 0 ? folhas[0] : null;
        }
    });

    useEffect(() => {
        if (folhaHoje) {
            setFolhaAtual(folhaHoje);
            setProducao(folhaHoje.producao || criarProducaoVazia());
            setEquipes(folhaHoje.equipes || criarEquipesVazias());
            setCapa(folhaHoje.capa || '');
            setRetalho(folhaHoje.retalho || '');
            setObservacoes(folhaHoje.observacoes || '');
        }
    }, [folhaHoje]);

    const criarFolhaMutation = useMutation({
        mutationFn: async () => {
            const novaFolha = await base44.entities.FolhaProdutividade.create({
                data: hoje,
                producao: criarProducaoVazia(),
                equipes: criarEquipesVazias(),
                capa: '',
                retalho: '',
                observacoes: '',
                status: 'em_andamento'
            });
            return novaFolha;
        },
        onSuccess: (novaFolha) => {
            setFolhaAtual(novaFolha);
            setProducao(criarProducaoVazia());
            setEquipes(criarEquipesVazias());
            setCapa('');
            setRetalho('');
            setObservacoes('');
            setHasChanges(false);
            queryClient.invalidateQueries(['folha-hoje']);
            toast.success('Nova folha criada com sucesso!');
        }
    });

    const salvarMutation = useMutation({
        mutationFn: async () => {
            if (!folhaAtual) return;
            await base44.entities.FolhaProdutividade.update(folhaAtual.id, {
                producao,
                equipes,
                capa,
                retalho,
                observacoes
            });
        },
        onSuccess: () => {
            setHasChanges(false);
            queryClient.invalidateQueries(['folha-hoje']);
            toast.success('Folha salva com sucesso!');
        }
    });

    const handleUpdateProducao = (newProducao) => {
        setProducao(newProducao);
        setHasChanges(true);
    };

    const handleUpdateEquipe = (numero, config) => {
        const newEquipes = equipes.map(eq => 
            eq.numero === numero ? config : eq
        );
        setEquipes(newEquipes);
        setHasChanges(true);
    };

    const handleUpdateRodape = (campo, valor) => {
        if (campo === 'capa') setCapa(valor);
        if (campo === 'retalho') setRetalho(valor);
        if (campo === 'observacoes') setObservacoes(valor);
        setHasChanges(true);
    };

    const handleImprimir = () => {
        window.print();
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Header fixo */}
            <div className="bg-white border-b border-slate-200 sticky top-0 z-10 print:hidden">
                <div className="max-w-[1600px] mx-auto px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <h1 className="text-xl font-bold text-slate-800">Produtividade das Equipes</h1>
                        <p className="text-sm text-slate-500">
                            {folhaAtual ? 'Folha do dia atual' : 'Nenhuma folha criada para hoje'}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {!folhaAtual && (
                            <Button
                                onClick={() => criarFolhaMutation.mutate()}
                                disabled={criarFolhaMutation.isPending}
                                className="bg-blue-600 hover:bg-blue-700"
                            >
                                {criarFolhaMutation.isPending ? (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                ) : (
                                    <Plus className="w-4 h-4 mr-2" />
                                )}
                                Nova Folha
                            </Button>
                        )}
                        {folhaAtual && (
                            <>
                                <Button
                                    onClick={() => salvarMutation.mutate()}
                                    disabled={salvarMutation.isPending || !hasChanges}
                                    variant={hasChanges ? "default" : "outline"}
                                    className={hasChanges ? "bg-green-600 hover:bg-green-700" : ""}
                                >
                                    {salvarMutation.isPending ? (
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    ) : hasChanges ? (
                                        <Save className="w-4 h-4 mr-2" />
                                    ) : (
                                        <CheckCircle className="w-4 h-4 mr-2" />
                                    )}
                                    {hasChanges ? 'Salvar' : 'Salvo'}
                                </Button>
                                <Button
                                    onClick={handleImprimir}
                                    variant="outline"
                                >
                                    <Printer className="w-4 h-4 mr-2" />
                                    Imprimir
                                </Button>
                            </>
                        )}
                        <Link to={createPageUrl('ArquivoMorto')}>
                            <Button variant="outline">
                                <Archive className="w-4 h-4 mr-2" />
                                Arquivo Morto
                            </Button>
                        </Link>
                    </div>
                </div>
            </div>

            {/* Conteúdo principal */}
            <div className="max-w-[1600px] mx-auto px-4 py-6" ref={printRef}>
                {folhaAtual ? (
                    <>
                        <CabecalhoFolha data={folhaAtual.data} />
                        
                        <div className="bg-white border border-slate-200 rounded-lg p-4 overflow-hidden">
                            <TabelaProdutividade
                                producao={producao}
                                equipes={equipes}
                                onUpdateProducao={handleUpdateProducao}
                                onUpdateEquipe={handleUpdateEquipe}
                            />
                        </div>

                        <RodapeFolha
                            capa={capa}
                            retalho={retalho}
                            observacoes={observacoes}
                            onUpdate={handleUpdateRodape}
                        />
                    </>
                ) : (
                    <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
                        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Plus className="w-8 h-8 text-slate-400" />
                        </div>
                        <h2 className="text-lg font-semibold text-slate-800 mb-2">
                            Nenhuma folha para hoje
                        </h2>
                        <p className="text-slate-500 mb-4">
                            Clique em "Nova Folha" para criar a folha de produtividade do dia
                        </p>
                        <Button
                            onClick={() => criarFolhaMutation.mutate()}
                            disabled={criarFolhaMutation.isPending}
                            className="bg-blue-600 hover:bg-blue-700"
                        >
                            {criarFolhaMutation.isPending ? (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                                <Plus className="w-4 h-4 mr-2" />
                            )}
                            Criar Nova Folha
                        </Button>
                    </div>
                )}
            </div>

            {/* Estilos para impressão */}
            <style>{`
                @media print {
                    body {
                        print-color-adjust: exact;
                        -webkit-print-color-adjust: exact;
                    }
                    .print\\:hidden {
                        display: none !important;
                    }
                }
            `}</style>
        </div>
    );
}