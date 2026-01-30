import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Printer, Edit, Save, X, Medal } from 'lucide-react';
import { format, startOfMonth, endOfMonth, addMonths, subMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function Comissao() {
    const [editandoNomes, setEditandoNomes] = useState(false);
    const [editandoDescarte, setEditandoDescarte] = useState(false);
    const [descarte, setDescarte] = useState(2.2);
    const [mesAno, setMesAno] = useState(new Date());
    const queryClient = useQueryClient();

    // Nomes padrão das equipes
    const nomesEquipesPadrao = [
        { numero: '01', montador: 'MANOER SILVEIRA', ajudante: 'JOHNY LOPES', passadeira: '' },
        { numero: '02', montador: 'LUIZ DE SOUZA PRESTES JUNIOR', ajudante: 'ROBERTA DE LIMA', passadeira: 'GRACIELE SOUZA NUNES' },
        { numero: '03', montador: 'DIOGO LOURENÇO HEIDEN', ajudante: 'RUAN ADRIANO', passadeira: '' },
        { numero: '04', montador: 'MATEUS HUK DO NASCIMENTO', ajudante: 'GABRIEL SIMÃO', passadeira: 'ANDRESSA APARECIDA PIRES MUNHOZ' },
        { numero: '05', montador: 'GEDEÃO SOARES', ajudante: 'JULIANO DA SILVEIRA', passadeira: '' },
        { numero: '06', montador: 'ADRIANO DA SILVA', ajudante: 'GERSON GONÇALVES', passadeira: '' },
        { numero: '07', montador: 'GILSON LEANDRO CARNEIRO', ajudante: 'ALISSON RODRIGO SESINI', passadeira: 'CLEUZA SOUZA DE ALMEIDA' },
        { numero: '08', montador: 'GUILHERME GUSTAVO LEME', ajudante: 'ADENILSON JOSE RODRIGUES DE ALMEIDA', passadeira: '' },
        { numero: '09', montador: 'LEONARDO LOPES', ajudante: 'OSNI PENTER', passadeira: 'GABRIELI SOUZA NUNES' },
        { numero: '10', montador: 'CRISTIANE DOS SANTOS', ajudante: 'ISAIAS RIBEIRO', passadeira: 'TAINARA OLEGARIO' },
        { numero: '11', montador: 'CELSO SOARES DA ROCHA', ajudante: 'GILBERTO MACHADO', passadeira: '' },
        { numero: '12', montador: 'GILBERTO MACHADO', ajudante: 'TALITA BONETES', passadeira: 'KAROLAINE BATISTA' },
        { numero: '13', montador: 'ELIZEU ELONKO MOREIRA', ajudante: 'YURI GABRIEL', passadeira: '' },
        { numero: '14', montador: 'TALITA STEFANY HACK ZATTAR', ajudante: '', passadeira: '' },
        { numero: '15', montador: '', ajudante: '', passadeira: '' },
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
        if (config) {
            if (config.equipes) setNomesEquipes(config.equipes);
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

    // Calcular médias por equipe
    const calcularMediasPorEquipe = () => {
        if (!folhas || folhas.length === 0) return {};

        const medias = {};
        const totalDias = folhas.length;

        // Para cada equipe (01 a 15)
        for (let eq = 1; eq <= 15; eq++) {
            const equipeNum = eq.toString().padStart(2, '0');
            let totalCapa = 0;
            let totalRT = 0;
            let diasComDados = 0;

            folhas.forEach(folha => {
                const equipeConfig = folha.equipes?.find(e => e.numero === equipeNum);
                if (!equipeConfig) return;

                // Calcular horas RT
                const horasRT = calcularHorasRetalho(equipeConfig.periodos_retalho || []);
                const horasCapa = 9 - horasRT;

                // Pegar o total M³ da equipe
                const m3Equipe = folha.totalM3Mesclado?.porEquipe?.[equipeNum] || 0;

                // Calcular capa e RT usando a mesma lógica da tabela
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

    const medias = calcularMediasPorEquipe();

    // Calcular ranking
    const calcularRanking = () => {
        const rankingCapa = Object.entries(medias)
            .map(([eq, data]) => ({ equipe: eq, valor: data.capa }))
            .sort((a, b) => b.valor - a.valor)
            .slice(0, 3);

        const rankingRT = Object.entries(medias)
            .map(([eq, data]) => ({ equipe: eq, valor: data.rt }))
            .sort((a, b) => b.valor - a.valor)
            .slice(0, 3);

        return { rankingCapa, rankingRT };
    };

    const { rankingCapa, rankingRT } = calcularRanking();

    const getMedalha = (posicao) => {
        const cores = ['text-yellow-500', 'text-gray-400', 'text-amber-600'];
        return <Medal className={`w-5 h-5 ${cores[posicao]} inline-block ml-2`} />;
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
                    @page { size: A4; margin: 10mm; }
                    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                    .no-print { display: none !important; }
                    .print-page { page-break-after: always; }
                    table { font-size: 8pt; }
                    th, td { padding: 2px 4px !important; }
                }
            `}</style>

            <div className="max-w-[1200px] mx-auto">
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

                {/* Tabela de Comissão */}
                <div className="bg-white rounded-lg shadow-lg p-6">
                    {/* Cabeçalho da impressão */}
                    <div className="flex items-center justify-between mb-4 pb-4 border-b-2 border-slate-800">
                        <img 
                            src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/55ba81d58_6756071f-752e-4aff-a20a-6ee2a127137a.png" 
                            alt="Logo" 
                            className="h-12 object-contain"
                        />
                        <div className="text-center flex-1">
                            <h2 className="text-xl font-bold">Comissão colagem / Mês de {format(mesAno, 'MMMM yyyy', { locale: ptBR }).toUpperCase()} - DIA</h2>
                            <p className="text-sm text-slate-600">Período: {format(dataInicio, 'dd/MM/yyyy')} a {format(dataFim, 'dd/MM/yyyy')}</p>
                        </div>
                    </div>

                    {/* Descarte editável */}
                    <div className="no-print mb-4 flex items-center gap-2">
                        <span className="text-sm font-medium">Descarte:</span>
                        {editandoDescarte ? (
                            <>
                                <Input 
                                    type="number" 
                                    value={descarte} 
                                    onChange={(e) => setDescarte(parseFloat(e.target.value))}
                                    className="w-24 h-8"
                                    step="0.1"
                                />
                                <Button size="sm" onClick={salvarDescarte}>Salvar</Button>
                                <Button size="sm" variant="outline" onClick={() => setEditandoDescarte(false)}>Cancelar</Button>
                            </>
                        ) : (
                            <>
                                <span className="font-bold">{descarte}</span>
                                <Button size="sm" variant="ghost" onClick={() => setEditandoDescarte(true)}>
                                    <Edit className="w-3 h-3" />
                                </Button>
                            </>
                        )}
                    </div>

                    {/* Tabela principal */}
                    <table className="w-full border-collapse text-xs">
                        <thead>
                            <tr className="bg-slate-200">
                                <th className="border border-slate-400 p-2" rowSpan="2">EQUIPE</th>
                                <th className="border border-slate-400 p-2" rowSpan="2">FUNÇÃO</th>
                                <th className="border border-slate-400 p-2" rowSpan="2">PREMIAÇÃO</th>
                                <th className="border border-slate-400 p-2" rowSpan="2">ERRO MONTAGEM</th>
                                <th className="border border-slate-400 p-2" rowSpan="2">OBS</th>
                                <th className="border border-slate-400 p-2" rowSpan="2">TOTAL LÍQUIDO</th>
                                <th className="border border-slate-400 p-2" rowSpan="2">NOME</th>
                            </tr>
                        </thead>
                        <tbody>
                            {nomesEquipes.map((equipe, idx) => {
                                const media = medias[equipe.numero] || { capa: 0, rt: 0 };
                                const premiacao = media.capa + media.rt;
                                const erroMontagem = descarte;
                                const totalLiquido = premiacao - erroMontagem;

                                const roles = [
                                    { label: 'Montador', nome: equipe.montador, campo: 'montador' },
                                    { label: 'Ajudante', nome: equipe.ajudante, campo: 'ajudante' },
                                    equipe.passadeira ? { label: 'Passadeira', nome: equipe.passadeira, campo: 'passadeira' } : null
                                ].filter(Boolean);

                                return (
                                    <React.Fragment key={equipe.numero}>
                                        {roles.map((role, roleIdx) => (
                                            <tr key={`${equipe.numero}-${roleIdx}`} className="hover:bg-slate-50">
                                                {roleIdx === 0 && (
                                                    <>
                                                        <td className="border border-slate-300 p-2 font-bold text-center bg-slate-100" rowSpan={roles.length}>
                                                            Equipe {equipe.numero}
                                                        </td>
                                                    </>
                                                )}
                                                <td className="border border-slate-300 p-2">{role.label}</td>
                                                {roleIdx === 0 && (
                                                    <>
                                                        <td className="border border-slate-300 p-2 text-right" rowSpan={roles.length}>
                                                            {premiacao.toFixed(2)}
                                                        </td>
                                                        <td className="border border-slate-300 p-2 text-right" rowSpan={roles.length}>
                                                            {erroMontagem.toFixed(2)}
                                                        </td>
                                                        <td className="border border-slate-300 p-2" rowSpan={roles.length}></td>
                                                        <td className="border border-slate-300 p-2 text-right font-bold" rowSpan={roles.length}>
                                                            {totalLiquido.toFixed(2)}
                                                        </td>
                                                    </>
                                                )}
                                                <td className="border border-slate-300 p-2">
                                                    {editandoNomes ? (
                                                        <Input
                                                            value={role.nome}
                                                            onChange={(e) => atualizarNome(equipe.numero, role.campo, e.target.value)}
                                                            className="h-7 text-xs"
                                                        />
                                                    ) : (
                                                        role.nome
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </React.Fragment>
                                );
                            })}
                        </tbody>
                    </table>

                    {/* Ranking */}
                    <div className="mt-8 grid grid-cols-2 gap-6">
                        <div>
                            <h3 className="text-lg font-bold mb-3 text-slate-800">Ranking - Capinha</h3>
                            <div className="space-y-2">
                                {rankingCapa.map((item, idx) => {
                                    const equipe = nomesEquipes.find(e => e.numero === item.equipe);
                                    return (
                                        <div key={idx} className="bg-slate-100 p-3 rounded flex items-center justify-between">
                                            <div className="flex items-center">
                                                <span className="font-bold mr-3">{idx + 1}º</span>
                                                <div>
                                                    <div className="font-medium">Equipe {item.equipe}</div>
                                                    <div className="text-xs text-slate-600">{equipe?.montador}</div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className="font-bold">{item.valor.toFixed(2)}</span>
                                                {getMedalha(idx)}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div>
                            <h3 className="text-lg font-bold mb-3 text-slate-800">Ranking - Retalho</h3>
                            <div className="space-y-2">
                                {rankingRT.map((item, idx) => {
                                    const equipe = nomesEquipes.find(e => e.numero === item.equipe);
                                    return (
                                        <div key={idx} className="bg-slate-100 p-3 rounded flex items-center justify-between">
                                            <div className="flex items-center">
                                                <span className="font-bold mr-3">{idx + 1}º</span>
                                                <div>
                                                    <div className="font-medium">Equipe {item.equipe}</div>
                                                    <div className="text-xs text-slate-600">{equipe?.montador}</div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className="font-bold">{item.valor.toFixed(2)}</span>
                                                {getMedalha(idx)}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}