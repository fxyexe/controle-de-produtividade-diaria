import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Lock } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Printer, Edit, Save, X, Calendar } from 'lucide-react';
import { format, addMonths, subMonths, eachDayOfInterval, getDate } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function Comissao() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [editandoNomes, setEditandoNomes] = useState(false);
    const [editandoDescarte, setEditandoDescarte] = useState(false);

    useEffect(() => {
        base44.auth.me().then(userData => {
            setUser(userData);
            setLoading(false);
        }).catch(() => {
            setLoading(false);
        });
    }, []);
    const [descarte, setDescarte] = useState(25.00);
    const [mesAno, setMesAno] = useState(new Date());
    const [turnoAtivo, setTurnoAtivo] = useState('dia');
    const [mostrarProducaoMensal, setMostrarProducaoMensal] = useState(false);
    const queryClient = useQueryClient();

    // Nomes padrão das equipes
    const nomesEquipesPadrao = [
        { numero: '01', montador: 'CLEBERSON', ajudante: 'FERNANDO', passadeira: '' },
        { numero: '02', montador: 'ELINTON CARVALHO', ajudante: 'JEAN', passadeira: 'GRACIELE SOUZA NUNES' },
        { numero: '03', montador: 'ELITON VEIGA', ajudante: 'GABRIEL LEMES', passadeira: '' },
        { numero: '04', montador: 'LUIZ', ajudante: 'OSNI', passadeira: 'ANDRESSA APARECIDA PIRES MUNHOZ' },
        { numero: '05', montador: 'GEDEÃO', ajudante: 'JULIANO', passadeira: '' },
        { numero: '06', montador: 'ADRIANO', ajudante: 'ROBERTA', passadeira: '' },
        { numero: '07', montador: 'GUINERME', ajudante: 'ALISSON', passadeira: 'CLEUZA SOUZA DE ALMEIDA' },
        { numero: '08', montador: 'ADENILSON', ajudante: 'BRUNO', passadeira: '' },
        { numero: '09', montador: 'LEONARDO', ajudante: '', passadeira: 'GABRIELI SOUZA NUNES' },
        { numero: '10', montador: 'MAICON', ajudante: 'SULIANE', passadeira: 'TAINARA OLEGARIO' },
        { numero: '11', montador: 'CELSO', ajudante: 'GILBERTO SOARES', passadeira: '' },
        { numero: '12', montador: 'TONI', ajudante: 'RUAN', passadeira: 'KAROLAINE BATISTA' },
        { numero: '13', montador: 'ELIZEU ELONKO MOREIRA', ajudante: 'YURI GABRIEL', passadeira: '' },
        { numero: '14', montador: 'NETO', ajudante: 'GABRIEL SIMÃO', passadeira: '' },
        { numero: '15', montador: '', ajudante: '', passadeira: '' },
        { numero: '16', montador: '', ajudante: '', passadeira: '' },
        { numero: '17', montador: '', ajudante: '', passadeira: '' },
        { numero: '18', montador: '', ajudante: '', passadeira: '' },
        { numero: '19', montador: '', ajudante: '', passadeira: '' },
        { numero: '20', montador: '', ajudante: '', passadeira: '' },
        { numero: '21', montador: '', ajudante: '', passadeira: '' },
        { numero: '22', montador: '', ajudante: '', passadeira: '' },
        { numero: '23', montador: '', ajudante: '', passadeira: '' },
        { numero: '24', montador: '', ajudante: '', passadeira: '' },
        { numero: '25', montador: '', ajudante: '', passadeira: '' },
    ];

    const [nomesEquipes, setNomesEquipes] = useState(nomesEquipesPadrao);

    // Buscar configuração salva
    const { data: config } = useQuery({
        queryKey: ['comissaoConfig'],
        queryFn: async () => {
            const configs = await base44.entities.ComissaoConfig.list();
            return configs[0] || null;
        },
    });

    useEffect(() => {
        if (config && config.equipes) {
            // Mesclar equipes salvas com equipes padrão para garantir que todas 1-25 existam
            const equipesAtualizadas = nomesEquipesPadrao.map(padrao => {
                const salva = config.equipes.find(e => e.numero === padrao.numero);
                return salva || padrao;
            });
            setNomesEquipes(equipesAtualizadas);
            if (config.descarte) setDescarte(config.descarte);
        }
    }, [config]);

    // Salvar configuração
    const saveConfigMutation = useMutation({
        mutationFn: async (data) => {
            if (config?.id) {
                return await base44.entities.ComissaoConfig.update(config.id, data);
            } else {
                return await base44.entities.ComissaoConfig.create(data);
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['comissaoConfig'] });
        },
    });

    const salvarNomes = () => {
        saveConfigMutation.mutate({ equipes: nomesEquipes, descarte });
        setEditandoNomes(false);
    };

    const salvarDescarte = () => {
        saveConfigMutation.mutate({ equipes: nomesEquipes, descarte });
        setEditandoDescarte(false);
    };

    // Calcular período (dia 26 do mês anterior até dia 25 do mês atual)
    const calcularPeriodo = (mesAno) => {
        const ano = mesAno.getFullYear();
        const mes = mesAno.getMonth();
        
        const dataInicio = new Date(ano, mes - 1, 26);
        const dataFim = new Date(ano, mes, 25);
        
        return { dataInicio, dataFim };
    };

    const { dataInicio, dataFim } = calcularPeriodo(mesAno);

    // Buscar todas as folhas do período
    const { data: folhas, isLoading } = useQuery({
        queryKey: ['folhasComissao', dataInicio, dataFim],
        queryFn: async () => {
            const todasFolhas = await base44.entities.FolhaProdutividade.list();
            return todasFolhas.filter(f => {
                const dataFolha = new Date(f.data);
                return dataFolha >= dataInicio && dataFolha <= dataFim && f.status === 'finalizada';
            });
        },
    });

    // Calcular médias por equipe e turno
    const calcularMediasPorEquipe = (turno) => {
        if (!folhas || folhas.length === 0) return {};

        const folhasFiltradas = folhas.filter(f => f.turno === turno);
        const medias = {};

        for (let eq = 1; eq <= 15; eq++) {
            const equipeNum = eq.toString().padStart(2, '0');
            let totalCapa = 0;
            let totalRT = 0;
            let diasComDados = 0;

            folhasFiltradas.forEach(folha => {
                const equipeConfig = folha.equipes?.find(e => e.numero === equipeNum);
                if (!equipeConfig) return;

                const horasRT = calcularHorasRetalho(equipeConfig.periodos_retalho || []);
                const horasCapa = 9 - horasRT;
                const m3Equipe = folha.totalM3Mesclado?.porEquipe?.[equipeNum] || 0;

                const TABELA_VALORES = {
                    '800': { rt: 15.1, capa: 22.1, total: 37.2 },
                    '650': { rt: 14.1, capa: 21.1, total: 35.2 },
                    '500': { rt: 13.1, capa: 19.1, total: 32.2 },
                    '400': { rt: 12.1, capa: 18.1, total: 30.2 },
                    '300': { rt: 11.1, capa: 17.1, total: 28.2 },
                    '200': { rt: 10.1, capa: 15.1, total: 25.2 },
                    '80': { rt: 9.1, capa: 10.1, total: 19.2 }
                };

                const resultados = {};
                Object.keys(TABELA_VALORES).forEach(col => {
                    const valores = TABELA_VALORES[col];
                    const rtCalc = horasRT * valores.rt;
                    const capaCalc = horasCapa * valores.capa;
                    const totalCalc = rtCalc + capaCalc;
                    const resultado = totalCalc / 9;
                    resultados[col] = { resultado, valores };
                });

                let colunaMaisProxima = '800';
                let menorDiferenca = Infinity;
                
                Object.keys(resultados).forEach(col => {
                    const diff = Math.abs(m3Equipe - resultados[col].resultado);
                    if (diff < menorDiferenca) {
                        menorDiferenca = diff;
                        colunaMaisProxima = col;
                    }
                });

                const res = resultados[colunaMaisProxima];
                const capaFinal = m3Equipe - res.resultado + res.valores.capa;
                const rtFinal = capaFinal - 7;

                totalCapa += capaFinal;
                totalRT += rtFinal;
                diasComDados++;
            });

            if (diasComDados > 0) {
                medias[equipeNum] = {
                    capa: totalCapa / diasComDados,
                    rt: totalRT / diasComDados,
                    diasComDados
                };
            }
        }

        return medias;
    };

    const calcularHorasRetalho = (periodos) => {
        if (!periodos || periodos.length === 0) return 0;
        
        return periodos.reduce((total, periodo) => {
            if (!periodo.inicio || !periodo.fim) return total;
            
            const [hInicio, mInicio] = periodo.inicio.split(':').map(Number);
            const [hFim, mFim] = periodo.fim.split(':').map(Number);
            
            let minutosInicio = hInicio * 60 + mInicio;
            let minutosFim = hFim * 60 + mFim;
            
            if (minutosFim < minutosInicio) {
                minutosFim += 24 * 60;
            }
            
            const totalMinutos = minutosFim - minutosInicio;
            return total + (totalMinutos / 60);
        }, 0);
    };

    const medias = calcularMediasPorEquipe(turnoAtivo);

    // Calcular ranking
    const calcularRanking = () => {
        const equipesComDados = Object.entries(medias).filter(([_, data]) => data.capa > 0 || data.rt > 0);
        
        const rankingCapa = equipesComDados
            .map(([eq, data]) => ({ equipe: eq, valor: data.capa }))
            .sort((a, b) => b.valor - a.valor);

        const rankingRT = equipesComDados
            .map(([eq, data]) => ({ equipe: eq, valor: data.rt }))
            .sort((a, b) => b.valor - a.valor);

        const posicoesCapa = {};
        rankingCapa.forEach((item, idx) => {
            posicoesCapa[item.equipe] = idx + 1;
        });

        const posicoesRT = {};
        rankingRT.forEach((item, idx) => {
            posicoesRT[item.equipe] = idx + 1;
        });

        return { posicoesCapa, posicoesRT };
    };

    const { posicoesCapa, posicoesRT } = calcularRanking();

    // Calcular produção diária por equipe
    const calcularProducaoDiaria = () => {
        if (!folhas || folhas.length === 0) return { capa: {}, rt: {} };

        const folhasFiltradas = folhas.filter(f => f.turno === turnoAtivo);
        const producaoCapa = {};
        const producaoRT = {};

        // Gerar todas as datas do período
        const diasPeriodo = eachDayOfInterval({ start: dataInicio, end: dataFim });
        
        for (let eq = 1; eq <= 25; eq++) {
            const equipeNum = eq.toString().padStart(2, '0');
            producaoCapa[equipeNum] = {};
            producaoRT[equipeNum] = {};

            diasPeriodo.forEach(dia => {
                const diaKey = format(dia, 'yyyy-MM-dd');
                const folhaDia = folhasFiltradas.find(f => f.data === diaKey);

                if (folhaDia) {
                    const equipeConfig = folhaDia.equipes?.find(e => e.numero === equipeNum);
                    if (equipeConfig) {
                        const horasRT = calcularHorasRetalho(equipeConfig.periodos_retalho || []);
                        const horasCapa = 9 - horasRT;
                        const m3Equipe = folhaDia.totalM3Mesclado?.porEquipe?.[equipeNum] || 0;

                        const TABELA_VALORES = {
                            '800': { rt: 15.1, capa: 22.1, total: 37.2 },
                            '650': { rt: 14.1, capa: 21.1, total: 35.2 },
                            '500': { rt: 13.1, capa: 19.1, total: 32.2 },
                            '400': { rt: 12.1, capa: 18.1, total: 30.2 },
                            '300': { rt: 11.1, capa: 17.1, total: 28.2 },
                            '200': { rt: 10.1, capa: 15.1, total: 25.2 },
                            '80': { rt: 9.1, capa: 10.1, total: 19.2 }
                        };

                        const resultados = {};
                        Object.keys(TABELA_VALORES).forEach(col => {
                            const valores = TABELA_VALORES[col];
                            const rtCalc = horasRT * valores.rt;
                            const capaCalc = horasCapa * valores.capa;
                            const totalCalc = rtCalc + capaCalc;
                            const resultado = totalCalc / 9;
                            resultados[col] = { resultado, valores };
                        });

                        let colunaMaisProxima = '800';
                        let menorDiferenca = Infinity;
                        
                        Object.keys(resultados).forEach(col => {
                            const diff = Math.abs(m3Equipe - resultados[col].resultado);
                            if (diff < menorDiferenca) {
                                menorDiferenca = diff;
                                colunaMaisProxima = col;
                            }
                        });

                        const res = resultados[colunaMaisProxima];
                        const capaFinal = m3Equipe - res.resultado + res.valores.capa;
                        const rtFinal = capaFinal - 7;

                        producaoCapa[equipeNum][diaKey] = capaFinal;
                        producaoRT[equipeNum][diaKey] = rtFinal;
                    }
                }
            });
        }

        return { capa: producaoCapa, rt: producaoRT };
    };

    const { capa: producaoCapa, rt: producaoRT } = calcularProducaoDiaria();

    // Fórmulas de comissão
    const calcularComissaoMontador = (capa, rt) => {
        let valorCapa = 0;
        if (capa >= 30.1) valorCapa = 1200;
        else if (capa >= 26.1) valorCapa = 1000;
        else if (capa >= 24.1) valorCapa = 800;
        else if (capa >= 22.1) valorCapa = 650;
        else if (capa >= 21.1) valorCapa = 500;
        else if (capa >= 19.1) valorCapa = 400;
        else if (capa >= 17.1) valorCapa = 300;
        else if (capa >= 15.1) valorCapa = 200;
        else if (capa >= 10.1) valorCapa = 80;
        else valorCapa = 0;

        let valorRT = 0;
        if (rt >= 23.1) valorRT = 1200;
        else if (rt >= 19.1) valorRT = 1000;
        else if (rt >= 17.1) valorRT = 800;
        else if (rt >= 16.1) valorRT = 650;
        else if (rt >= 15.1) valorRT = 500;
        else if (rt >= 12.1) valorRT = 400;
        else if (rt >= 10.1) valorRT = 300;
        else if (rt >= 9.1) valorRT = 180;
        else valorRT = 0;

        return { valorCapa, valorRT };
    };

    const calcularComissaoAjudante = (capa, rt) => {
        let valorCapa = 0;
        if (capa >= 30.1) valorCapa = 1200;
        else if (capa >= 26.1) valorCapa = 1000;
        else if (capa >= 24.1) valorCapa = 800;
        else if (capa >= 22.1) valorCapa = 450;
        else if (capa >= 21.1) valorCapa = 300;
        else if (capa >= 19.1) valorCapa = 240;
        else if (capa >= 17.1) valorCapa = 180;
        else if (capa >= 15.1) valorCapa = 120;
        else if (capa >= 10.1) valorCapa = 48;
        else valorCapa = 0;

        let valorRT = 0;
        if (rt >= 23.1) valorRT = 1200;
        else if (rt >= 19.1) valorRT = 1000;
        else if (rt >= 17.1) valorRT = 800;
        else if (rt >= 16.1) valorRT = 500;
        else if (rt >= 15.1) valorRT = 400;
        else if (rt >= 12.1) valorRT = 300;
        else if (rt >= 10.1) valorRT = 180;
        else if (rt >= 9.1) valorRT = 100;
        else valorRT = 0;

        return { valorCapa, valorRT };
    };

    const handlePrint = () => {
        window.print();
    };

    const atualizarNome = (numero, campo, valor) => {
        setNomesEquipes(prev => 
            prev.map(eq => eq.numero === numero ? { ...eq, [campo]: valor } : eq)
        );
    };

    const mesAnterior = () => setMesAno(subMonths(mesAno, 1));
    const mesProximo = () => setMesAno(addMonths(mesAno, 1));

    if (loading) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (!user || user.role !== 'admin') {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center p-4">
                <div className="max-w-md w-full bg-card border border-border rounded-2xl p-8 text-center shadow-lg">
                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Lock className="w-8 h-8 text-red-600" />
                    </div>
                    <h2 className="text-2xl font-bold text-foreground mb-2">Acesso Restrito</h2>
                    <p className="text-muted-foreground mb-4">
                        Esta página está disponível apenas para administradores.
                    </p>
                    <p className="text-sm text-muted-foreground">
                        Entre em contato com um administrador do sistema se precisar acessar esta funcionalidade.
                    </p>
                </div>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <div className="text-slate-600">Carregando dados...</div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 p-6">
            <style>{`
                @media print {
                    @page { size: A4 landscape; margin: 10mm; }
                    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                    .no-print { display: none !important; }
                    .page-break { page-break-after: avoid; page-break-inside: avoid; }
                    table { font-size: 9pt; width: 100%; }
                    th, td { padding: 3px 5px !important; }
                    .print-title { font-size: 14pt; }
                    img { max-height: 40px; }
                    .bg-white { margin-bottom: 15px; }
                    header, nav, [class*="base44"], [id*="base44"], [data-base44] { display: none !important; visibility: hidden !important; }
                    body::before, body::after, html::before, html::after { content: none !important; display: none !important; }
                }
            `}</style>

            <div className="max-w-[1400px] mx-auto">
                {/* Cabeçalho - não imprimir */}
                <div className="no-print mb-6 flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <Button onClick={mesAnterior}>← Mês Anterior</Button>
                        <h1 className="text-2xl font-bold text-slate-800">
                            Comissão - {format(mesAno, 'MMMM yyyy', { locale: ptBR }).toUpperCase()}
                        </h1>
                        <Button onClick={mesProximo}>Mês Seguinte →</Button>
                    </div>
                    <div className="flex gap-2">
                        <Button 
                            onClick={() => setMostrarProducaoMensal(true)} 
                            className="bg-indigo-600 hover:bg-indigo-700"
                        >
                            <Calendar className="w-4 h-4 mr-2" /> Produção Mensal
                        </Button>
                        <Button 
                            onClick={() => setTurnoAtivo('dia')} 
                            variant={turnoAtivo === 'dia' ? 'default' : 'outline'}
                        >
                            DIA
                        </Button>
                        <Button 
                            onClick={() => setTurnoAtivo('noite')} 
                            variant={turnoAtivo === 'noite' ? 'default' : 'outline'}
                        >
                            NOITE
                        </Button>
                        {editandoNomes ? (
                            <>
                                <Button onClick={salvarNomes} className="bg-green-600 hover:bg-green-700">
                                    <Save className="w-4 h-4 mr-2" /> Salvar Nomes
                                </Button>
                                <Button onClick={() => setEditandoNomes(false)} variant="outline">
                                    <X className="w-4 h-4 mr-2" /> Cancelar
                                </Button>
                            </>
                        ) : (
                            <Button onClick={() => setEditandoNomes(true)} variant="outline">
                                <Edit className="w-4 h-4 mr-2" /> Editar Nomes
                            </Button>
                        )}
                        <Button onClick={handlePrint} className="bg-blue-600 hover:bg-blue-700">
                            <Printer className="w-4 h-4 mr-2" /> Imprimir
                        </Button>
                    </div>
                </div>

                {/* Primeira Tabela */}
                <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
                    <div className="flex items-center justify-center mb-4 pb-4 border-b-2 border-slate-800">
                        <div className="text-center flex-1">
                            <h2 className="text-xl font-bold print-title">Premiação da Colagem</h2>
                            <p className="text-sm text-slate-600">Período: {format(dataInicio, 'dd/MM')} a {format(dataFim, 'dd/MM')}</p>
                        </div>
                    </div>

                    <table className="w-full border-collapse text-xs">
                        <thead>
                            <tr className="bg-slate-200">
                                <th className="border border-slate-400 p-2 text-left">ESQUADRO</th>
                                <th className="border border-slate-400 p-2">Capinha</th>
                                <th className="border border-slate-400 p-2">Retalho</th>
                                <th className="border border-slate-400 p-2">Descarte</th>
                                <th className="border border-slate-400 p-2" colSpan="2">Ranking</th>
                            </tr>
                            <tr className="bg-slate-200">
                                <th className="border border-slate-400 p-1"></th>
                                <th className="border border-slate-400 p-1"></th>
                                <th className="border border-slate-400 p-1"></th>
                                <th className="border border-slate-400 p-1"></th>
                                <th className="border border-slate-400 p-1">Capinha</th>
                                <th className="border border-slate-400 p-1">Retalho</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(() => {
                                // Define equipes baseado no turno
                                const equipesParaMostrar = turnoAtivo === 'dia' 
                                    ? [1,2,3,4,5,6,7,8,9,10,11,12,14,15] // Pula o 13
                                    : [16,17,18,19,15,21,22,23,24,25]; // Noite
                                
                                return equipesParaMostrar.map((eq) => {
                                    const equipeNum = eq.toString().padStart(2, '0');
                                    const equipe = nomesEquipes.find(e => e.numero === equipeNum);
                                    
                                    // Buscar dados de produção mensal
                                    const valores = producaoCapa[equipeNum] || {};
                                    const valoresRT = producaoRT[equipeNum] || {};
                                    const valoresArrayCapa = Object.values(valores).filter(v => v > 0);
                                    const valoresArrayRT = Object.values(valoresRT).filter(v => v > 0);
                                    const mediaCapa = valoresArrayCapa.length > 0 
                                        ? valoresArrayCapa.reduce((a, b) => a + b, 0) / valoresArrayCapa.length 
                                        : 0;
                                    const mediaRT = valoresArrayRT.length > 0 
                                        ? valoresArrayRT.reduce((a, b) => a + b, 0) / valoresArrayRT.length 
                                        : 0;

                                    const posicaoCapa = posicoesCapa[equipeNum] || 15;
                                    const posicaoRT = posicoesRT[equipeNum] || 15;
                                    
                                    const nomeEquipe = equipe 
                                        ? `${eq}- ${equipe.montador || ''} / ${equipe.ajudante || ''}`
                                        : `${eq}-`;

                                    return (
                                        <tr key={eq} className="hover:bg-slate-50">
                                            <td className="border border-slate-300 p-2 text-left font-medium">
                                                {editandoNomes ? (
                                                    <div className="flex gap-1">
                                                        <span className="self-center text-xs font-bold">{eq}-</span>
                                                        <Input
                                                            value={equipe?.montador || ''}
                                                            onChange={(e) => atualizarNome(equipeNum, 'montador', e.target.value)}
                                                            className="h-7 text-xs"
                                                            placeholder="Montador"
                                                        />
                                                        <span className="self-center">/</span>
                                                        <Input
                                                            value={equipe?.ajudante || ''}
                                                            onChange={(e) => atualizarNome(equipeNum, 'ajudante', e.target.value)}
                                                            className="h-7 text-xs"
                                                            placeholder="Ajudante"
                                                        />
                                                    </div>
                                                ) : (
                                                    nomeEquipe
                                                )}
                                            </td>
                                            <td className={`border border-slate-300 p-2 text-center font-medium ${
                                                mediaCapa >= 30 ? 'bg-green-200' : 
                                                mediaCapa >= 25 ? 'bg-green-100' :
                                                mediaCapa > 0 ? 'bg-white' : 'bg-gray-100'
                                            }`}>
                                                {mediaCapa > 0 ? mediaCapa.toFixed(2) : '0,00'}
                                            </td>
                                            <td className={`border border-slate-300 p-2 text-center font-medium ${
                                                mediaRT >= 25 ? 'bg-green-200' : 
                                                mediaRT >= 20 ? 'bg-green-100' :
                                                mediaRT > 0 ? 'bg-white' : 'bg-gray-100'
                                            }`}>
                                                {mediaRT > 0 ? mediaRT.toFixed(2) : '0,00'}
                                            </td>
                                            <td className="border border-slate-300 p-2 text-center">
                                                {mediaCapa > 0 || mediaRT > 0 ? '1,8' : '0,0'}
                                            </td>
                                            <td className="border border-slate-300 p-2 text-center bg-gray-100">
                                                {mediaCapa > 0 ? posicaoCapa : 15}
                                            </td>
                                            <td className="border border-slate-300 p-2 text-center bg-gray-100">
                                                {mediaRT > 0 ? posicaoRT : 15}
                                            </td>
                                        </tr>
                                    );
                                });
                            })()}
                        </tbody>
                    </table>
                </div>

                {/* Segunda Tabela - Comissões Detalhadas */}
                <div className="bg-white rounded-lg shadow-lg p-6 page-break">
                    <div className="flex items-center justify-center mb-4 pb-4 border-b-2 border-slate-800">
                        <div className="text-center flex-1">
                            <h2 className="text-xl font-bold print-title">Premiação da Colagem</h2>
                        </div>
                    </div>

                    <table className="w-full border-collapse text-xs">
                        <thead>
                            <tr className="bg-slate-200">
                                <th className="border border-slate-400 p-2" rowSpan="2">ESQUADRO</th>
                                <th className="border border-slate-400 p-2" colSpan="4">MONTADOR</th>
                                <th className="border border-slate-400 p-2" colSpan="4">AJUDANTE</th>
                                <th className="border border-slate-400 p-2" rowSpan="2">PASSADEIRA<br/>PREMIAÇÃO</th>
                            </tr>
                            <tr className="bg-slate-200">
                                <th className="border border-slate-400 p-1">CAPINHA</th>
                                <th className="border border-slate-400 p-1">RETALHO</th>
                                <th className="border border-slate-400 p-1">DESCARTE</th>
                                <th className="border border-slate-400 p-1">PREMIAÇÃO</th>
                                <th className="border border-slate-400 p-1">CAPINHA</th>
                                <th className="border border-slate-400 p-1">RETALHO</th>
                                <th className="border border-slate-400 p-1">DESCARTE</th>
                                <th className="border border-slate-400 p-1">PREMIAÇÃO</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(() => {
                                // Define equipes baseado no turno
                                const equipesParaMostrar = turnoAtivo === 'dia' 
                                    ? [1,2,3,4,5,6,7,8,9,10,11,12,14,15] // Pula o 13
                                    : [16,17,18,19,15,21,22,23,24,25]; // Noite
                                
                                return equipesParaMostrar.map((eq) => {
                                    const equipeNum = eq.toString().padStart(2, '0');
                                    const equipe = nomesEquipes.find(e => e.numero === equipeNum);
                                    
                                    // Buscar dados de produção mensal
                                    const valores = producaoCapa[equipeNum] || {};
                                    const valoresRT = producaoRT[equipeNum] || {};
                                    const valoresArrayCapa = Object.values(valores).filter(v => v > 0);
                                    const valoresArrayRT = Object.values(valoresRT).filter(v => v > 0);
                                    const mediaCapa = valoresArrayCapa.length > 0 
                                        ? valoresArrayCapa.reduce((a, b) => a + b, 0) / valoresArrayCapa.length 
                                        : 0;
                                    const mediaRT = valoresArrayRT.length > 0 
                                        ? valoresArrayRT.reduce((a, b) => a + b, 0) / valoresArrayRT.length 
                                        : 0;

                                    const comissaoMont = calcularComissaoMontador(mediaCapa, mediaRT);
                                    const comissaoAjud = calcularComissaoAjudante(mediaCapa, mediaRT);
                                    
                                    const premiaMontador = (comissaoMont.valorCapa + comissaoMont.valorRT) / 2;
                                    const premiaAjudante = (comissaoAjud.valorCapa + comissaoAjud.valorRT) / 2;
                                    const premiaPassadeira = (premiaMontador + premiaAjudante) / 2;
                                    
                                    const nomeEquipe = equipe 
                                        ? `${eq}- ${equipe.montador || ''} / ${equipe.ajudante || ''}`
                                        : `${eq}-`;

                                    const temProducao = mediaCapa > 0 || mediaRT > 0;

                                    return (
                                        <tr key={eq} className={turnoAtivo === 'dia' && eq <= 14 ? "bg-green-50" : "hover:bg-slate-50"}>
                                            <td className="border border-slate-300 p-2 font-medium">{nomeEquipe}</td>
                                            <td className="border border-slate-300 p-2 text-center">
                                                {temProducao ? `R$ ${comissaoMont.valorCapa.toFixed(2)}` : 'R$ 0,00'}
                                            </td>
                                            <td className="border border-slate-300 p-2 text-center">
                                                {temProducao ? `R$ ${comissaoMont.valorRT.toFixed(2)}` : 'R$ 0,00'}
                                            </td>
                                            <td className="border border-slate-300 p-2 text-center">
                                                {temProducao ? 'R$ 25,00' : 'R$ 0,00'}
                                            </td>
                                            <td className="border border-slate-300 p-2 text-center font-bold">
                                                {temProducao ? `R$ ${premiaMontador.toFixed(2)}` : 'R$ 0,00'}
                                            </td>
                                            <td className="border border-slate-300 p-2 text-center">
                                                {temProducao ? `R$ ${comissaoAjud.valorCapa.toFixed(2)}` : 'R$ 0,00'}
                                            </td>
                                            <td className="border border-slate-300 p-2 text-center">
                                                {temProducao ? `R$ ${comissaoAjud.valorRT.toFixed(2)}` : 'R$ 0,00'}
                                            </td>
                                            <td className="border border-slate-300 p-2 text-center">
                                                {temProducao ? 'R$ 25,00' : 'R$ 0,00'}
                                            </td>
                                            <td className="border border-slate-300 p-2 text-center font-bold">
                                                {temProducao ? `R$ ${premiaAjudante.toFixed(2)}` : 'R$ 0,00'}
                                            </td>
                                            <td className="border border-slate-300 p-2 text-center font-bold">
                                                {temProducao && equipe?.passadeira ? `R$ ${premiaPassadeira.toFixed(2)}` : temProducao ? `R$ ${premiaPassadeira.toFixed(2)}` : 'R$ 0,00'}
                                            </td>
                                        </tr>
                                    );
                                });
                            })()}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal de Produção Mensal */}
            <Dialog open={mostrarProducaoMensal} onOpenChange={setMostrarProducaoMensal}>
                <DialogContent className="max-w-[95vw] max-h-[95vh] overflow-auto">
                    <DialogHeader>
                        <DialogTitle>
                            Produção Mensal - {format(mesAno, 'MMMM yyyy', { locale: ptBR }).toUpperCase()} - {turnoAtivo.toUpperCase()}
                        </DialogTitle>
                    </DialogHeader>

                    <div className="space-y-6">
                        {/* Tabela de Capa */}
                        <div>
                            <h3 className="text-lg font-bold text-center mb-3 bg-slate-100 p-2 rounded">
                                Média produção capinha
                            </h3>
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse text-xs">
                                    <thead>
                                        <tr className="bg-slate-200">
                                            <th className="border border-slate-400 p-1 sticky left-0 bg-slate-200 z-10">Equipe</th>
                                            {eachDayOfInterval({ start: dataInicio, end: dataFim }).map(dia => (
                                                <th key={dia.toISOString()} className="border border-slate-400 p-1 min-w-[50px]">
                                                    {getDate(dia)}
                                                </th>
                                            ))}
                                            <th className="border border-slate-400 p-1 bg-yellow-100 font-bold">Média</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {Array.from({ length: 25 }, (_, i) => i + 1).map(eq => {
                                            const equipeNum = eq.toString().padStart(2, '0');
                                            const valores = producaoCapa[equipeNum] || {};
                                            const valoresArray = Object.values(valores).filter(v => v > 0);
                                            const media = valoresArray.length > 0 
                                                ? valoresArray.reduce((a, b) => a + b, 0) / valoresArray.length 
                                                : 0;

                                            return (
                                                <tr key={eq} className="hover:bg-slate-50">
                                                    <td className="border border-slate-300 p-1 font-bold sticky left-0 bg-white z-10">
                                                        Equipe {eq}
                                                    </td>
                                                    {eachDayOfInterval({ start: dataInicio, end: dataFim }).map(dia => {
                                                        const diaKey = format(dia, 'yyyy-MM-dd');
                                                        const valor = valores[diaKey];
                                                        const bgColor = valor > 0 
                                                            ? valor >= 30 ? 'bg-green-200' 
                                                            : valor >= 25 ? 'bg-blue-200'
                                                            : valor >= 20 ? 'bg-orange-200'
                                                            : 'bg-red-100'
                                                            : '';
                                                        return (
                                                            <td key={dia.toISOString()} className={`border border-slate-300 p-1 text-right ${bgColor}`}>
                                                                {valor > 0 ? valor.toFixed(2) : ''}
                                                            </td>
                                                        );
                                                    })}
                                                    <td className="border border-slate-300 p-1 text-right font-bold bg-yellow-50">
                                                        {media > 0 ? media.toFixed(2) : '0,00'}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Tabela de RT */}
                        <div>
                            <h3 className="text-lg font-bold text-center mb-3 bg-slate-100 p-2 rounded">
                                Média produção retalho
                            </h3>
                            <div className="overflow-x-auto">
                                <table className="w-full border-collapse text-xs">
                                    <thead>
                                        <tr className="bg-slate-200">
                                            <th className="border border-slate-400 p-1 sticky left-0 bg-slate-200 z-10">Equipe</th>
                                            {eachDayOfInterval({ start: dataInicio, end: dataFim }).map(dia => (
                                                <th key={dia.toISOString()} className="border border-slate-400 p-1 min-w-[50px]">
                                                    {getDate(dia)}
                                                </th>
                                            ))}
                                            <th className="border border-slate-400 p-1 bg-yellow-100 font-bold">Média</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {Array.from({ length: 25 }, (_, i) => i + 1).map(eq => {
                                            const equipeNum = eq.toString().padStart(2, '0');
                                            const valores = producaoRT[equipeNum] || {};
                                            const valoresArray = Object.values(valores).filter(v => v > 0);
                                            const media = valoresArray.length > 0 
                                                ? valoresArray.reduce((a, b) => a + b, 0) / valoresArray.length 
                                                : 0;

                                            return (
                                                <tr key={eq} className="hover:bg-slate-50">
                                                    <td className="border border-slate-300 p-1 font-bold sticky left-0 bg-white z-10">
                                                        Equipe {eq}
                                                    </td>
                                                    {eachDayOfInterval({ start: dataInicio, end: dataFim }).map(dia => {
                                                        const diaKey = format(dia, 'yyyy-MM-dd');
                                                        const valor = valores[diaKey];
                                                        const bgColor = valor > 0 
                                                            ? valor >= 25 ? 'bg-green-200' 
                                                            : valor >= 20 ? 'bg-blue-200'
                                                            : valor >= 15 ? 'bg-orange-200'
                                                            : 'bg-red-100'
                                                            : '';
                                                        return (
                                                            <td key={dia.toISOString()} className={`border border-slate-300 p-1 text-right ${bgColor}`}>
                                                                {valor > 0 ? valor.toFixed(2) : ''}
                                                            </td>
                                                        );
                                                    })}
                                                    <td className="border border-slate-300 p-1 text-right font-bold bg-yellow-50">
                                                        {media > 0 ? media.toFixed(2) : '0,00'}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}