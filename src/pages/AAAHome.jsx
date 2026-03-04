import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Printer, Save, Archive, Loader2, CheckCircle, FileText, Merge, Trash2, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

import TabelaProdutividade from "@/components/produtividade/TabelaProdutividade";
import CabecalhoFolha from "@/components/produtividade/CabecalhoFolha";
import RodapeFolha from "@/components/produtividade/RodapeFolha";
import ResumoProducaoPorEquipe from "@/components/produtividade/ResumoProducaoPorEquipe";
import ControlePedidos from "@/components/produtividade/ControlePedidos";
import PullToRefresh from "@/components/PullToRefresh";
import VerificarAcesso from "@/components/VerificarAcesso";

const HORAS_DIA = ['08:00', '09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];
const HORAS_NOITE = ['17:00', '18:00', '19:00', '20:00', '21:00', '22:00', '23:00', '00:00', '01:00', '02:00'];
const EQUIPES_DIA = Array.from({ length: 14 }, (_, i) => String(i + 1).padStart(2, '0')).filter(eq => eq !== '13');
const EQUIPES_NOITE = Array.from({ length: 14 }, (_, i) => String(i + 15).padStart(2, '0')).filter(eq => !['23', '24'].includes(eq));

const criarProducaoVazia = (turno = 'dia') => {
    const horas = turno === 'noite' ? HORAS_NOITE : HORAS_DIA;
    const equipes = turno === 'noite' ? EQUIPES_NOITE : EQUIPES_DIA;
    const producao = horas.map(hora => ({
        hora,
        total: 0
    }));
    
    equipes.forEach(eq => {
        producao.forEach(row => {
            row[`equipe${eq}`] = null;
        });
    });
    
    return producao;
};

const criarEquipesVazias = (turno = 'dia') => {
    const equipes = turno === 'noite' ? EQUIPES_NOITE : EQUIPES_DIA;
    return equipes.map(num => ({
        numero: num, dimensao: '', espessura_mm: 0, largura_mm: 0, comprimento_mm: 0
    }));
};

export default function AAAHome() {
    const queryClient = useQueryClient();
    const hoje = format(new Date(), 'yyyy-MM-dd');
    
    const [folhaAtual, setFolhaAtual] = useState(null);
    const [producao, setProducao] = useState(criarProducaoVazia());
    const [equipes, setEquipes] = useState(criarEquipesVazias());
    const [capa, setCapa] = useState('');
    const [retalho, setRetalho] = useState('');
    const [observacoes, setObservacoes] = useState('');
    const [qualidade, setQualidade] = useState('');
    const [contrato, setContrato] = useState('');
    const [hasChanges, setHasChanges] = useState(false);
    
    const [showNovaFolhaDialog, setShowNovaFolhaDialog] = useState(false);
    const [novaFolhaDescricao, setNovaFolhaDescricao] = useState('');
    const [turnoSelecionado, setTurnoSelecionado] = useState(null);
    
    const [showMesclarDialog, setShowMesclarDialog] = useState(false);
    const [folhasSelecionadas, setFolhasSelecionadas] = useState([]);
    const [pedidos, setPedidos] = useState([]);
    const [fechando, setFechando] = useState(false);

    const { data: folhasHoje = [], isLoading } = useQuery({
        queryKey: ['folhas-hoje', hoje],
        queryFn: async () => {
            const folhas = await base44.entities.FolhaProdutividade.filter({ data: hoje, status: 'em_andamento' }, 'numero_folha');
            return folhas;
        }
    });

    useEffect(() => {
        if (folhasHoje.length > 0 && !folhaAtual) {
            carregarFolha(folhasHoje[0]);
        }
    }, [folhasHoje]);

    const carregarFolha = (folha) => {
        setFolhaAtual(folha);
        const turnoFolha = folha.turno || 'dia';
        setProducao(folha.producao || criarProducaoVazia(turnoFolha));
        setEquipes(folha.equipes || criarEquipesVazias(turnoFolha));
        setCapa(folha.capa || '');
        setRetalho(folha.retalho || '');
        setObservacoes(folha.observacoes || '');
        setQualidade(folha.qualidade || '');
        setContrato(folha.contrato || '');
        setTotalM3Mesclado(folha.totalM3Mesclado || null);
        setPedidos(folha.pedidos || []);
        setHasChanges(false);
    };

    const criarFolhaMutation = useMutation({
        mutationFn: async ({ descricao, turno }) => {
            const proximoNumero = folhasHoje.length + 1;
            const novaFolha = await base44.entities.FolhaProdutividade.create({
                data: hoje,
                numero_folha: proximoNumero,
                descricao: descricao || `Folha ${proximoNumero} - ${turno === 'noite' ? 'Noite' : 'Dia'}`,
                producao: criarProducaoVazia(turno),
                equipes: criarEquipesVazias(turno),
                capa: '', retalho: '', observacoes: '',
                status: 'em_andamento',
                turno: turno,
                pedidos: []
            });
            return novaFolha;
        },
        onSuccess: (novaFolha) => {
            queryClient.invalidateQueries(['folhas-hoje']);
            carregarFolha(novaFolha);
            setShowNovaFolhaDialog(false);
            setNovaFolhaDescricao('');
            setTurnoSelecionado(null);
            toast.success('Nova folha criada!');
        }
    });

    const salvarMutation = useMutation({
        mutationFn: async () => {
            if (!folhaAtual) return;
            console.log('Salvando - qualidade:', qualidade, 'contrato:', contrato);
            await base44.entities.FolhaProdutividade.update(folhaAtual.id, {
                producao, 
                equipes, 
                capa, 
                retalho, 
                observacoes, 
                qualidade, 
                contrato, 
                totalM3Mesclado,
                pedidos
            });
        },
        onMutate: async () => {
            await queryClient.cancelQueries(['folhas-hoje', hoje]);
            const previousData = queryClient.getQueryData(['folhas-hoje', hoje]);
            
            queryClient.setQueryData(['folhas-hoje', hoje], (old) => {
                return old?.map(f => f.id === folhaAtual.id ? {
                    ...f,
                    producao,
                    equipes,
                    capa,
                    retalho,
                    observacoes,
                    qualidade,
                    contrato,
                    totalM3Mesclado,
                    pedidos
                } : f);
            });
            
            setHasChanges(false);
            toast.success('Salvando...');
            return { previousData };
        },
        onSuccess: () => {
            setFolhaAtual({
                ...folhaAtual,
                producao,
                equipes,
                capa,
                retalho,
                observacoes,
                qualidade,
                contrato,
                totalM3Mesclado,
                pedidos
            });
            queryClient.invalidateQueries(['folhas-hoje']);
            toast.success('Folha salva!');
        },
        onError: (err, variables, context) => {
            if (context?.previousData) {
                queryClient.setQueryData(['folhas-hoje', hoje], context.previousData);
            }
            setHasChanges(true);
            toast.error('Erro ao salvar');
        }
    });

    const excluirFolhaMutation = useMutation({
        mutationFn: async (id) => {
            await base44.entities.FolhaProdutividade.delete(id);
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['folhas-hoje']);
            setFolhaAtual(null);
            toast.success('Folha excluída!');
        }
    });

    const [totalM3Mesclado, setTotalM3Mesclado] = useState(null);

    const calcularM3Folha = (folha) => {
        if (!folha.producao || !folha.equipes) return 0;
        
        const equipesArray = folha.turno === 'noite' ? EQUIPES_NOITE : EQUIPES_DIA;
        let totalM3 = 0;
        equipesArray.forEach(eqNum => {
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

    const mesclarFolhas = async () => {
        if (folhasSelecionadas.length < 2) {
            toast.error('Selecione pelo menos 2 folhas para mesclar');
            return;
        }

        const folhasParaMesclar = folhasHoje.filter(f => folhasSelecionadas.includes(f.id)).sort((a, b) => a.numero_folha - b.numero_folha);

        // Mesclar produção (somar valores) - usar turno da primeira folha
        const turnoBase = folhasParaMesclar[0].turno || 'dia';
        const producaoMesclada = criarProducaoVazia(turnoBase);

        // Mesclar equipes - usar a última configuração de cada equipe
        const equipesMescladas = criarEquipesVazias(turnoBase);
        const equipesArray = turnoBase === 'noite' ? EQUIPES_NOITE : EQUIPES_DIA;

        // Mapear histórico de materiais por equipe e hora
        const historicoMaterialPorEquipe = {};
        equipesArray.forEach(eqNum => {
            historicoMaterialPorEquipe[eqNum] = [];
        });

        // Processar cada folha em ordem
        folhasParaMesclar.forEach(folha => {
            if (folha.producao) {
                const folhaEquipes = folha.turno === 'noite' ? EQUIPES_NOITE : EQUIPES_DIA;
                folha.producao.forEach((row, idx) => {
                    folhaEquipes.forEach(eq => {
                        const key = `equipe${eq}`;
                        const val = row[key];
                        if (val && !isNaN(val) && val > 0) {
                            // Somar produção
                            producaoMesclada[idx][key] = (producaoMesclada[idx][key] || 0) + val;

                            // Registrar material usado nessa hora
                            const config = folha.equipes?.find(e => e.numero === eq);
                            if (config?.dimensao) {
                                historicoMaterialPorEquipe[eq].push({
                                    hora: row.hora,
                                    horaIdx: idx,
                                    espessura: config.espessura_mm,
                                    dimensao: config.dimensao,
                                    qualidade: config.qualidade || '',
                                    contrato: config.contrato || ''
                                });
                            }
                        }
                    });
                });
            }
        });

        // Para cada equipe, usar a configuração da PRIMEIRA folha (para manter na coluna DIMENSÃO)
        // E preservar os períodos de retalho
        equipesArray.forEach((eqNum, idx) => {
            const historico = historicoMaterialPorEquipe[eqNum];
            if (historico.length > 0) {
                const primeiraConfig = historico[0]; // Usar a primeira, não a última
                
                // Buscar períodos de retalho da primeira folha que tinha essa equipe
                let periodosRetalho = [];
                for (const folha of folhasParaMesclar) {
                    const configFolha = folha.equipes?.find(e => e.numero === eqNum);
                    if (configFolha && configFolha.periodos_retalho) {
                        periodosRetalho = configFolha.periodos_retalho;
                        break; // Usar períodos da primeira folha que tinha essa equipe
                    }
                }
                
                equipesMescladas[idx] = {
                    numero: eqNum,
                    dimensao: primeiraConfig.dimensao,
                    espessura_mm: primeiraConfig.espessura,
                    largura_mm: parseInt(primeiraConfig.dimensao.split('x')[1]) || 0,
                    comprimento_mm: parseInt(primeiraConfig.dimensao.split('x')[2]) || 0,
                    qualidade: primeiraConfig.qualidade,
                    contrato: primeiraConfig.contrato,
                    periodos_retalho: periodosRetalho
                };
            }
        });

        // Detectar mudanças de material (dimensão + produto)
        equipesArray.forEach(eq => {
            const historico = historicoMaterialPorEquipe[eq];

            // Agrupar por dimensão E produto para detectar mudanças
            let materialAnterior = null;
            historico.forEach(registro => {
                const materialAtual = `${registro.espessura}x${registro.dimensao}|${registro.qualidade || ''}|${registro.contrato || ''}`;

                if (materialAnterior && materialAnterior !== materialAtual) {
                    // Mudança detectada!
                    const horaIdx = registro.horaIdx;

                    if (!producaoMesclada[horaIdx].mudancasEquipes) {
                        producaoMesclada[horaIdx].mudancasEquipes = {};
                    }

                    producaoMesclada[horaIdx].mudancasEquipes[eq] = {
                        espessura: registro.espessura,
                        dimensao: registro.dimensao,
                        qualidade: registro.qualidade,
                        contrato: registro.contrato
                    };
                }

                materialAnterior = materialAtual;
            });
        });

        // Recalcular totais de peças
        producaoMesclada.forEach(row => {
            let total = 0;
            equipesArray.forEach(eq => {
                const val = row[`equipe${eq}`];
                if (val) total += val;
            });
            row.total = total;
        });

        // Calcular M³, Capa e RT somando os totais de cada folha individual
        const m3PorEquipe = {};
        const capaPorEquipe = {};
        const rtPorEquipe = {};
        equipesArray.forEach(eq => {
            m3PorEquipe[eq] = 0;
            capaPorEquipe[eq] = 0;
            rtPorEquipe[eq] = 0;
        });

        folhasParaMesclar.forEach(folha => {
            // Para cada equipe, calcular o M³, Capa e RT dessa folha
            const folhaEquipes = folha.turno === 'noite' ? EQUIPES_NOITE : EQUIPES_DIA;
            folhaEquipes.forEach(eqNum => {
                const config = folha.equipes?.find(e => e.numero === eqNum) || {};
                const totalPecas = folha.producao.reduce((acc, row) => {
                    const val = row[`equipe${eqNum}`];
                    return acc + (val && !isNaN(val) ? val : 0);
                }, 0);
                
                if (config.espessura_mm && config.largura_mm && config.comprimento_mm && totalPecas) {
                    const m3 = totalPecas * (config.espessura_mm / 1000) * (config.largura_mm / 1000) * (config.comprimento_mm / 1000);
                    m3PorEquipe[eqNum] += m3;
                    
                    // Calcular Capa e RT para esta folha
                    const horasRT = (config?.periodos_retalho || []).reduce((total, periodo) => {
                        if (!periodo.inicio || !periodo.fim) return total;
                        const [hInicio, mInicio] = periodo.inicio.split(':').map(Number);
                        const [hFim, mFim] = periodo.fim.split(':').map(Number);
                        let minutosInicio = hInicio * 60 + mInicio;
                        let minutosFim = hFim * 60 + mFim;
                        if (minutosFim < minutosInicio) minutosFim += 24 * 60;
                        return total + ((minutosFim - minutosInicio) / 60);
                    }, 0);
                    
                    const horasCapa = 9 - horasRT;
                    
                    const TABELA_VALORES = {
                        '800': { rt: 15.1, capa: 22.1 },
                        '650': { rt: 14.1, capa: 21.1 },
                        '500': { rt: 13.1, capa: 19.1 },
                        '400': { rt: 12.1, capa: 18.1 },
                        '300': { rt: 11.1, capa: 17.1 },
                        '200': { rt: 10.1, capa: 15.1 },
                        '80': { rt: 9.1, capa: 10.1 }
                    };
                    
                    const resultados = {};
                    Object.keys(TABELA_VALORES).forEach(col => {
                        const valores = TABELA_VALORES[col];
                        const totalCalc = (horasRT * valores.rt) + (horasCapa * valores.capa);
                        resultados[col] = { resultado: totalCalc / 9, valores };
                    });
                    
                    let colunaMaisProxima = '800';
                    let menorDiferenca = Infinity;
                    Object.keys(resultados).forEach(col => {
                        const diff = Math.abs(m3 - resultados[col].resultado);
                        if (diff < menorDiferenca) {
                            menorDiferenca = diff;
                            colunaMaisProxima = col;
                        }
                    });
                    
                    const res = resultados[colunaMaisProxima];
                    const capaFolha = m3 - res.resultado + res.valores.capa;
                    const rtFolha = capaFolha - 7;
                    
                    // Somar individualmente se cada valor for positivo
                    if (capaFolha > 0) {
                        capaPorEquipe[eqNum] += capaFolha;
                    }
                    if (rtFolha > 0) {
                        rtPorEquipe[eqNum] += rtFolha;
                    }
                }
            });
        });

        const totalM3Somado = Object.values(m3PorEquipe).reduce((acc, val) => acc + val, 0);

        // Mesclar pedidos - agrupar por material+contrato e somar totais
        const pedidosMesclados = [];
        const pedidosMap = new Map();

        folhasParaMesclar.forEach(folha => {
            if (folha.pedidos && Array.isArray(folha.pedidos)) {
                folha.pedidos.forEach(pedido => {
                    const chave = `${pedido.espessura}_${pedido.dimensao}_${pedido.contrato}_${pedido.qualidade}`;
                    
                    if (pedidosMap.has(chave)) {
                        // Se já existe, manter o maior total_pedido (assumindo que é o mesmo pedido)
                        const existente = pedidosMap.get(chave);
                        if (pedido.total_pedido > existente.total_pedido) {
                            existente.total_pedido = pedido.total_pedido;
                        }
                    } else {
                        // Novo pedido
                        pedidosMap.set(chave, { ...pedido });
                    }
                });
            }
        });

        pedidosMesclados.push(...pedidosMap.values());

        // Criar descrição combinada
        const descricoes = folhasParaMesclar.map(f => f.descricao || `Folha ${f.numero_folha}`).join(' + ');
        const obs = folhasParaMesclar.map(f => f.observacoes).filter(Boolean).join('\n---\n');

        // Criar nova folha mesclada no banco de dados
        const proximoNumero = folhasHoje.length + 1;
        const novaFolhaMesclada = await base44.entities.FolhaProdutividade.create({
            data: hoje,
            numero_folha: proximoNumero,
            descricao: `MESCLADO: ${descricoes}`,
            producao: producaoMesclada,
            equipes: equipesMescladas,
            capa: folhasParaMesclar[0]?.capa || '',
            retalho: folhasParaMesclar[0]?.retalho || '',
            observacoes: obs,
            qualidade: folhasParaMesclar[0]?.qualidade || '',
            contrato: folhasParaMesclar[0]?.contrato || '',
            status: 'em_andamento',
            totalM3Mesclado: { total: totalM3Somado, porEquipe: m3PorEquipe, capaPorEquipe, rtPorEquipe },
            pedidos: pedidosMesclados
        });

        queryClient.invalidateQueries(['folhas-hoje']);
        carregarFolha(novaFolhaMesclada);
        setShowMesclarDialog(false);
        setFolhasSelecionadas([]);
        
        toast.success('Folhas mescladas e nova folha criada!');
    };

    const handleUpdateProducao = (newProducao) => {
        setProducao(newProducao);
        setHasChanges(true);
    };

    const handleUpdateEquipe = (numero, config) => {
        const newEquipes = equipes.map(eq => eq.numero === numero ? config : eq);
        setEquipes(newEquipes);
        setHasChanges(true);
    };

    const handleUpdateRodape = (campo, valor) => {
        if (campo === 'capa') setCapa(valor);
        if (campo === 'retalho') setRetalho(valor);
        if (campo === 'observacoes') setObservacoes(valor);
        if (campo === 'qualidade') setQualidade(valor);
        if (campo === 'contrato') setContrato(valor);
        setHasChanges(true);
    };

    const handleUpdatePedidos = (novosPedidos) => {
        setPedidos(novosPedidos);
        setHasChanges(true);
    };

    const fecharFolha = async () => {
        if (!confirm('Fechar esta folha de produção? Ela será movida para o arquivo morto e será gerada a folha de colagem.')) return;
        setFechando(true);
        try {
            const equipesArray = folhaAtual.turno === 'noite' ? EQUIPES_NOITE : EQUIPES_DIA;

            // --- GERAR FOLHA DE COLAGEM ---
            const itensAgrupados = {};
            equipesArray.forEach(eqNum => {
                const config = equipes.find(e => e.numero === eqNum);
                let materialAtual = {
                    espessura: config?.espessura_mm,
                    largura: config?.largura_mm,
                    comprimento: config?.comprimento_mm,
                    contrato: config?.contrato || contrato || 'S/N'
                };
                let pecas = 0;

                producao.forEach(row => {
                    const qtd = row[`equipe${eqNum}`] || 0;
                    if (row.mudancasEquipes && row.mudancasEquipes[eqNum]) {
                        // Salvar segmento anterior
                        if (pecas > 0 && materialAtual.espessura && materialAtual.largura && materialAtual.comprimento) {
                            const dim = `${materialAtual.largura}x${materialAtual.comprimento}`;
                            const chave = `${materialAtual.espessura}_${dim}_${materialAtual.contrato}`;
                            const m3val = pecas * (materialAtual.espessura / 1000) * (materialAtual.largura / 1000) * (materialAtual.comprimento / 1000);
                            if (!itensAgrupados[chave]) itensAgrupados[chave] = { pedido: materialAtual.contrato, espessura: materialAtual.espessura, dimensoes: dim, pcs: 0, m3: 0 };
                            itensAgrupados[chave].pcs += pecas;
                            itensAgrupados[chave].m3 += m3val;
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

                // Salvar último segmento
                if (pecas > 0 && materialAtual.espessura && materialAtual.largura && materialAtual.comprimento) {
                    const dim = `${materialAtual.largura}x${materialAtual.comprimento}`;
                    const chave = `${materialAtual.espessura}_${dim}_${materialAtual.contrato}`;
                    const m3val = pecas * (materialAtual.espessura / 1000) * (materialAtual.largura / 1000) * (materialAtual.comprimento / 1000);
                    if (!itensAgrupados[chave]) itensAgrupados[chave] = { pedido: materialAtual.contrato, espessura: materialAtual.espessura, dimensoes: dim, pcs: 0, m3: 0 };
                    itensAgrupados[chave].pcs += pecas;
                    itensAgrupados[chave].m3 += m3val;
                }
            });

            const itensColagem = Object.values(itensAgrupados);
            if (itensColagem.length > 0) {
                await base44.entities.FolhaColagem.create({
                    data: folhaAtual.data,
                    turno: folhaAtual.turno,
                    itens: itensColagem,
                    total_m3: itensColagem.reduce((acc, i) => acc + i.m3, 0),
                    folha_produtividade_id: folhaAtual.id
                });
            }

            // --- CALCULAR M³, CAPA E RT ---
            // Para folha mesclada: usar valores já calculados durante a mesclagem
            // Para folha normal: calcular agora
            let m3PorEquipe = {};
            let capaPorEquipe = {};
            let rtPorEquipe = {};

            const isMesclada = totalM3Mesclado && totalM3Mesclado.porEquipe && Object.keys(totalM3Mesclado.porEquipe).length > 0;

            if (isMesclada) {
                // Folha mesclada: usar os valores pré-calculados
                equipesArray.forEach(eqNum => {
                    m3PorEquipe[eqNum] = totalM3Mesclado.porEquipe[eqNum] || 0;
                    capaPorEquipe[eqNum] = totalM3Mesclado.capaPorEquipe?.[eqNum] || 0;
                    rtPorEquipe[eqNum] = totalM3Mesclado.rtPorEquipe?.[eqNum] || 0;
                });
            } else {
                // Folha normal: calcular M³, Capa e RT
                const TABELA_VALORES = {
                    '800': { rt: 15.1, capa: 22.1 },
                    '650': { rt: 14.1, capa: 21.1 },
                    '500': { rt: 13.1, capa: 19.1 },
                    '400': { rt: 12.1, capa: 18.1 },
                    '300': { rt: 11.1, capa: 17.1 },
                    '200': { rt: 10.1, capa: 15.1 },
                    '80':  { rt: 9.1,  capa: 10.1 }
                };

                equipesArray.forEach(eqNum => {
                    const config = equipes.find(e => e.numero === eqNum);
                    let totalM3Eq = 0;
                    let matAtual = config;
                    let pecasSeg = 0;

                    producao.forEach(row => {
                        const qtd = row[`equipe${eqNum}`] || 0;
                        if (row.mudancasEquipes && row.mudancasEquipes[eqNum]) {
                            if (pecasSeg > 0 && matAtual?.espessura_mm && matAtual?.largura_mm && matAtual?.comprimento_mm) {
                                totalM3Eq += pecasSeg * (matAtual.espessura_mm / 1000) * (matAtual.largura_mm / 1000) * (matAtual.comprimento_mm / 1000);
                            }
                            const m = row.mudancasEquipes[eqNum];
                            matAtual = { espessura_mm: m.espessura, largura_mm: parseInt(m.dimensao?.split('x')[1]) || 0, comprimento_mm: parseInt(m.dimensao?.split('x')[2]) || 0 };
                            pecasSeg = qtd;
                        } else {
                            pecasSeg += qtd;
                        }
                    });

                    if (pecasSeg > 0 && matAtual?.espessura_mm && matAtual?.largura_mm && matAtual?.comprimento_mm) {
                        totalM3Eq += pecasSeg * (matAtual.espessura_mm / 1000) * (matAtual.largura_mm / 1000) * (matAtual.comprimento_mm / 1000);
                    }

                    m3PorEquipe[eqNum] = totalM3Eq;

                    const horasRT = (config?.periodos_retalho || []).reduce((total, p) => {
                        if (!p.inicio || !p.fim) return total;
                        const [hI, mI] = p.inicio.split(':').map(Number);
                        const [hF, mF] = p.fim.split(':').map(Number);
                        let ini = hI * 60 + mI, fim = hF * 60 + mF;
                        if (fim < ini) fim += 24 * 60;
                        return total + (fim - ini) / 60;
                    }, 0);

                    const horasCapa = 9 - horasRT;
                    const resultados = {};
                    Object.keys(TABELA_VALORES).forEach(col => {
                        const v = TABELA_VALORES[col];
                        resultados[col] = { resultado: ((horasRT * v.rt) + (horasCapa * v.capa)) / 9, valores: v };
                    });

                    let colMaisProxima = '800', menorDiff = Infinity;
                    Object.keys(resultados).forEach(col => {
                        const diff = Math.abs(totalM3Eq - resultados[col].resultado);
                        if (diff < menorDiff) { menorDiff = diff; colMaisProxima = col; }
                    });

                    const res = resultados[colMaisProxima];
                    capaPorEquipe[eqNum] = totalM3Eq - res.resultado + res.valores.capa;
                    rtPorEquipe[eqNum] = capaPorEquipe[eqNum] - 7;
                });
            }

            // --- SALVAR E FECHAR ---
            await base44.entities.FolhaProdutividade.update(folhaAtual.id, {
                status: 'finalizada',
                producao,
                equipes,
                capa,
                retalho,
                observacoes,
                qualidade,
                contrato,
                turno: folhaAtual.turno,
                totalM3Mesclado: {
                    total: Object.values(m3PorEquipe).reduce((a, b) => a + b, 0),
                    porEquipe: m3PorEquipe,
                    capaPorEquipe,
                    rtPorEquipe
                },
                pedidos
            });

            queryClient.invalidateQueries(['folhas-hoje']);
            setFolhaAtual(null);
            toast.success('Folha fechada com sucesso!');
        } catch (err) {
            console.error('Erro ao fechar folha:', err);
            toast.error('Erro ao fechar: ' + err.message);
        } finally {
            setFechando(false);
        }
    };

    const gerarPDF = async () => {
        const elemento = document.getElementById('folha-producao-print');
        if (!elemento) return;
        
        toast.loading('Gerando PDF...');
        
        const container = elemento.parentElement;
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
        
        const nomeArquivo = `producao_${format(new Date(folhaAtual.data), 'dd-MM-yyyy')}_${folhaAtual.descricao?.replace(/[^a-z0-9]/gi, '_') || folhaAtual.numero_folha}.pdf`;
        pdf.save(nomeArquivo);
        
        toast.dismiss();
        toast.success('PDF gerado com sucesso!');
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-black flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-white" />
            </div>
        );
    }

    return (
        <VerificarAcesso setor="colagem">
            <PullToRefresh onRefresh={() => queryClient.invalidateQueries(['folhas-hoje'])}>
                <div className="min-h-screen bg-background">
                {/* Header */}
                <div className="bg-card/90 backdrop-blur-sm border-b border-border sticky top-0 z-10 print:hidden shadow-sm">
                <div className="px-4 py-3">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div>
                            <h1 className="text-lg font-bold text-foreground flex items-center gap-2">
                                <div className="w-7 h-7 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center">
                                    <span className="text-white text-xs">📊</span>
                                </div>
                                Produtividade Das Equipes - COLAGEM
                            </h1>
                            <p className="text-xs text-muted-foreground mt-1">
                                {format(new Date(), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })} • {folhasHoje.length} folha(s) hoje
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button onClick={() => setShowNovaFolhaDialog(true)} className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 h-8 text-xs">
                                <Plus className="w-3 h-3 mr-1" /> Nova Folha
                            </Button>
                            {folhasHoje.length >= 2 && (
                                <Button onClick={() => setShowMesclarDialog(true)} variant="outline" className="border-blue-200 hover:bg-blue-50 h-8 text-xs">
                                    <Merge className="w-3 h-3 mr-1" /> Mesclar
                                </Button>
                            )}
                            {folhaAtual && (
                                <>
                                    <Button
                                        onClick={() => salvarMutation.mutate()}
                                        disabled={salvarMutation.isPending || !hasChanges}
                                        variant={hasChanges ? "default" : "outline"}
                                        className={hasChanges ? "bg-green-600 hover:bg-green-700 h-8 text-xs" : "h-8 text-xs"}
                                    >
                                        {salvarMutation.isPending ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : 
                                         hasChanges ? <Save className="w-3 h-3 mr-1" /> : <CheckCircle className="w-3 h-3 mr-1" />}
                                        {hasChanges ? 'Salvar' : 'Salvo'}
                                    </Button>
                                    <Button onClick={() => window.print()} variant="outline" className="h-8 text-xs">
                                            <Printer className="w-3 h-3 mr-1" /> Imprimir
                                        </Button>
                                        <Button onClick={gerarPDF} variant="outline" className="h-8 text-xs">
                                            <FileText className="w-3 h-3 mr-1" /> PDF
                                        </Button>
                                    <Button
                                        className="h-8 text-xs border-orange-300 text-orange-700 hover:bg-orange-50"
                                        disabled={fechando}
                                        onClick={fecharFolha}
                                        variant="outline"
                                        >
                                        {fechando ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Archive className="w-3 h-3 mr-1" />}
                                        {fechando ? 'Fechando...' : 'Fechar'}
                                        </Button>
                                    {/* REMOVIDO - lógica movida para fecharFolha() */}
                                    {false && <Button onClick={async () => {
                                            if (!confirm('Fechar esta folha de produção? Ela será movida para o arquivo morto e será gerada a folha de colagem.')) return;
                                            setFechando(true);
                                            try {
                                                // Gerar folha de colagem considerando mudanças de material
                                                const itensAgrupados = {};
                                                const equipesArray = folhaAtual.turno === 'noite' ? EQUIPES_NOITE : EQUIPES_DIA;

                                                equipesArray.forEach(eqNum => {
                                                    const config = equipes.find(e => e.numero === eqNum);

                                                    // Mapear materiais usados por esta equipe ao longo do dia
                                                    let materialAtual = {
                                                        espessura: config?.espessura_mm,
                                                        largura: config?.largura_mm,
                                                        comprimento: config?.comprimento_mm,
                                                        contrato: config?.contrato || contrato || 'S/N'
                                                    };

                                                    let pecasSegmento = 0;

                                                    producao.forEach((row, idx) => {
                                                        const qtd = row[`equipe${eqNum}`] || 0;

                                                        // Verificar se há mudança de material nesta hora
                                                        if (row.mudancasEquipes && row.mudancasEquipes[eqNum]) {
                                                            // Salvar segmento anterior
                                                            if (pecasSegmento > 0 && materialAtual.espessura && materialAtual.largura && materialAtual.comprimento) {
                                                                const dimensoes = `${materialAtual.largura}x${materialAtual.comprimento}`;
                                                                const chave = `${materialAtual.espessura}_${dimensoes}_${materialAtual.contrato}`;
                                                                const m3 = pecasSegmento * (materialAtual.espessura / 1000) * (materialAtual.largura / 1000) * (materialAtual.comprimento / 1000);

                                                                if (!itensAgrupados[chave]) {
                                                                    itensAgrupados[chave] = {
                                                                        pedido: materialAtual.contrato,
                                                                        espessura: materialAtual.espessura,
                                                                        dimensoes: dimensoes,
                                                                        pcs: 0,
                                                                        m3: 0
                                                                    };
                                                                }

                                                                itensAgrupados[chave].pcs += pecasSegmento;
                                                                itensAgrupados[chave].m3 += m3;
                                                            }

                                                            // Novo material
                                                            const mudanca = row.mudancasEquipes[eqNum];
                                                            materialAtual = {
                                                                espessura: mudanca.espessura,
                                                                largura: parseInt(mudanca.dimensao.split('x')[1]) || 0,
                                                                comprimento: parseInt(mudanca.dimensao.split('x')[2]) || 0,
                                                                contrato: mudanca.contrato || 'S/N'
                                                            };
                                                            pecasSegmento = qtd;
                                                        } else {
                                                            pecasSegmento += qtd;
                                                        }
                                                    });

                                                    // Salvar segmento final
                                                    if (pecasSegmento > 0 && materialAtual.espessura && materialAtual.largura && materialAtual.comprimento) {
                                                        const dimensoes = `${materialAtual.largura}x${materialAtual.comprimento}`;
                                                        const chave = `${materialAtual.espessura}_${dimensoes}_${materialAtual.contrato}`;
                                                        const m3 = pecasSegmento * (materialAtual.espessura / 1000) * (materialAtual.largura / 1000) * (materialAtual.comprimento / 1000);

                                                        if (!itensAgrupados[chave]) {
                                                            itensAgrupados[chave] = {
                                                                pedido: materialAtual.contrato,
                                                                espessura: materialAtual.espessura,
                                                                dimensoes: dimensoes,
                                                                pcs: 0,
                                                                m3: 0
                                                            };
                                                        }

                                                        itensAgrupados[chave].pcs += pecasSegmento;
                                                        itensAgrupados[chave].m3 += m3;
                                                    }
                                                });

                                                const itensColagem = Object.values(itensAgrupados);
                                                const totalM3 = itensColagem.reduce((acc, item) => acc + item.m3, 0);

                                                // Criar folha de colagem
                                                if (itensColagem.length > 0) {
                                                    await base44.entities.FolhaColagem.create({
                                                        data: folhaAtual.data,
                                                        turno: folhaAtual.turno,
                                                        itens: itensColagem,
                                                        total_m3: totalM3,
                                                        folha_produtividade_id: folhaAtual.id
                                                    });
                                                }

                                                // Calcular e salvar M³, Capa e RT por equipe antes de fechar
                                                const m3PorEquipe = {};
                                                const capaPorEquipe = {};
                                                const rtPorEquipe = {};
                                                
                                                // Se é folha mesclada, usar os valores já calculados
                                                if (totalM3Mesclado && totalM3Mesclado.porEquipe && Object.keys(totalM3Mesclado.porEquipe).length > 0) {
                                                    equipesArray.forEach(eqNum => {
                                                        m3PorEquipe[eqNum] = totalM3Mesclado.porEquipe[eqNum] || 0;
                                                        capaPorEquipe[eqNum] = totalM3Mesclado.capaPorEquipe?.[eqNum] || 0;
                                                        rtPorEquipe[eqNum] = totalM3Mesclado.rtPorEquipe?.[eqNum] || 0;
                                                    });
                                                } else {
                                                equipesArray.forEach(eqNum => {
                                                    const config = equipes.find(e => e.numero === eqNum);

                                                    // Calcular M³
                                                    let totalM3Equipe = 0;
                                                    let materialAtual = config;
                                                    let pecasSegmento = 0;

                                                    producao.forEach((row) => {
                                                        const qtd = row[`equipe${eqNum}`] || 0;

                                                        if (row.mudancasEquipes && row.mudancasEquipes[eqNum]) {
                                                            if (pecasSegmento > 0 && materialAtual?.espessura_mm && materialAtual?.largura_mm && materialAtual?.comprimento_mm) {
                                                                const m3Segmento = pecasSegmento * (materialAtual.espessura_mm / 1000) * (materialAtual.largura_mm / 1000) * (materialAtual.comprimento_mm / 1000);
                                                                totalM3Equipe += m3Segmento;
                                                            }

                                                            const mudanca = row.mudancasEquipes[eqNum];
                                                            materialAtual = {
                                                                espessura_mm: mudanca.espessura,
                                                                largura_mm: parseInt(mudanca.dimensao.split('x')[1]) || 0,
                                                                comprimento_mm: parseInt(mudanca.dimensao.split('x')[2]) || 0
                                                            };
                                                            pecasSegmento = qtd;
                                                        } else {
                                                            pecasSegmento += qtd;
                                                        }
                                                    });

                                                    if (pecasSegmento > 0 && materialAtual?.espessura_mm && materialAtual?.largura_mm && materialAtual?.comprimento_mm) {
                                                        const m3Segmento = pecasSegmento * (materialAtual.espessura_mm / 1000) * (materialAtual.largura_mm / 1000) * (materialAtual.comprimento_mm / 1000);
                                                        totalM3Equipe += m3Segmento;
                                                    }

                                                    m3PorEquipe[eqNum] = totalM3Equipe;

                                                    // Calcular Capa e RT
                                                    const horasRT = (config?.periodos_retalho || []).reduce((total, periodo) => {
                                                        if (!periodo.inicio || !periodo.fim) return total;
                                                        const [hInicio, mInicio] = periodo.inicio.split(':').map(Number);
                                                        const [hFim, mFim] = periodo.fim.split(':').map(Number);
                                                        let minutosInicio = hInicio * 60 + mInicio;
                                                        let minutosFim = hFim * 60 + mFim;
                                                        if (minutosFim < minutosInicio) minutosFim += 24 * 60;
                                                        return total + ((minutosFim - minutosInicio) / 60);
                                                    }, 0);

                                                    const horasCapa = 9 - horasRT;

                                                    const TABELA_VALORES = {
                                                        '800': { rt: 15.1, capa: 22.1 },
                                                        '650': { rt: 14.1, capa: 21.1 },
                                                        '500': { rt: 13.1, capa: 19.1 },
                                                        '400': { rt: 12.1, capa: 18.1 },
                                                        '300': { rt: 11.1, capa: 17.1 },
                                                        '200': { rt: 10.1, capa: 15.1 },
                                                        '80': { rt: 9.1, capa: 10.1 }
                                                    };

                                                    const resultados = {};
                                                    Object.keys(TABELA_VALORES).forEach(col => {
                                                        const valores = TABELA_VALORES[col];
                                                        const totalCalc = (horasRT * valores.rt) + (horasCapa * valores.capa);
                                                        resultados[col] = { resultado: totalCalc / 9, valores };
                                                    });

                                                    let colunaMaisProxima = '800';
                                                    let menorDiferenca = Infinity;
                                                    Object.keys(resultados).forEach(col => {
                                                        const diff = Math.abs(totalM3Equipe - resultados[col].resultado);
                                                        if (diff < menorDiferenca) {
                                                            menorDiferenca = diff;
                                                            colunaMaisProxima = col;
                                                        }
                                                    });

                                                    const res = resultados[colunaMaisProxima];
                                                    const capaFinal = totalM3Equipe - res.resultado + res.valores.capa;
                                                    const rtFinal = capaFinal - 7;

                                                    capaPorEquipe[eqNum] = capaFinal;
                                                    rtPorEquipe[eqNum] = rtFinal;
                                                    m3PorEquipe[eqNum] = totalM3Equipe;
                                                });
                                                }

                                                    // Debug: ver valores antes de salvar
                                                    console.log('=== FECHANDO FOLHA ===');
                                                    console.log('Data da folha:', folhaAtual.data);
                                                    console.log('Turno:', folhaAtual.turno);
                                                    console.log('M³ por equipe:', m3PorEquipe);
                                                    console.log('Capa por equipe:', capaPorEquipe);
                                                    console.log('RT por equipe:', rtPorEquipe);
                                                    
                                                    // Fechar folha de produtividade (salvar tudo antes)
                                                    await base44.entities.FolhaProdutividade.update(folhaAtual.id, { 
                                                    status: 'finalizada',
                                                    producao,
                                                    equipes,
                                                    capa,
                                                    retalho,
                                                    observacoes,
                                                    qualidade,
                                                    contrato,
                                                    turno: folhaAtual.turno,
                                                    totalM3Mesclado: { 
                                                       total: Object.values(m3PorEquipe).reduce((a, b) => a + b, 0),
                                                       porEquipe: m3PorEquipe,
                                                       capaPorEquipe,
                                                       rtPorEquipe
                                                    },
                                                    pedidos
                                                    });
                                                    
                                                    console.log('Folha fechada com sucesso!');
                                                    queryClient.invalidateQueries(['folhas-hoje']);
                                                    setFolhaAtual(null);
                                                    toast.success('Folha fechada com sucesso!');
                                            } catch (err) {
                                                console.error('Erro ao fechar folha:', err);
                                                toast.error('Erro ao fechar folha: ' + err.message);
                                            } finally {
                                                setFechando(false);
                                            }
                                        }}
                                        variant="outline"
                                        >
                                        {fechando ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Archive className="w-3 h-3 mr-1" />}
                                        {fechando ? 'Fechando...' : 'Fechar'}
                                        </Button>
                                </>
                            )}
                            <Link to={createPageUrl('ArquivoMorto')}>
                                <Button variant="outline" className="h-8 text-xs">
                                    <Archive className="w-3 h-3 mr-1" /> Arquivo
                                </Button>
                            </Link>
                        </div>
                    </div>

                    {/* Tabs das folhas do dia */}
                    {folhasHoje.length > 0 && (
                        <div className="flex gap-2 mt-3 overflow-x-auto pb-2">
                            {folhasHoje.map(folha => (
                                <button
                                    key={folha.id}
                                    onClick={() => carregarFolha(folha)}
                                    className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-200 ${
                                        folhaAtual?.id === folha.id
                                            ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md'
                                            : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 hover:border-blue-200'
                                    }`}
                                >
                                    <FileText className="w-3 h-3" />
                                    {folha.descricao || `Folha ${folha.numero_folha}`}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Conteúdo */}
            <div className="px-4 py-4">
                {folhaAtual ? (
                    <>
                        <div id="folha-producao-print">
                            <div className="flex items-center justify-end mb-2 print:hidden">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-red-500 hover:text-red-700 hover:bg-red-50 h-7 text-xs"
                                    onClick={() => {
                                        if (confirm('Tem certeza que deseja excluir esta folha?')) {
                                            excluirFolhaMutation.mutate(folhaAtual.id);
                                        }
                                    }}
                                >
                                    <Trash2 className="w-3 h-3 mr-1" /> Excluir
                                </Button>
                            </div>
                            
                            <CabecalhoFolha data={folhaAtual.data} descricao={folhaAtual.descricao} />

                            <div className="bg-white border border-gray-300 rounded p-2 overflow-hidden">
                                <TabelaProdutividade
                                    producao={producao}
                                    equipes={equipes}
                                    onUpdateProducao={handleUpdateProducao}
                                    onUpdateEquipe={handleUpdateEquipe}
                                    totalM3Fixo={totalM3Mesclado}
                                />
                            </div>

                            <ResumoProducaoPorEquipe producao={producao} equipes={equipes} totalM3Mesclado={totalM3Mesclado} />

                            <ControlePedidos 
                                pedidos={pedidos}
                                onUpdatePedidos={handleUpdatePedidos}
                                producao={producao}
                                equipes={equipes}
                                dataFolha={folhaAtual.data}
                            />
                        </div>
                    </>
                ) : (
                    <div className="bg-card border border-border rounded-lg p-8 text-center">
                        <div className="w-16 h-16 bg-gradient-to-br from-primary/20 to-primary/40 rounded-xl flex items-center justify-center mx-auto mb-4">
                            <Plus className="w-8 h-8 text-primary" />
                        </div>
                        <h2 className="text-lg font-bold text-foreground mb-2">Nenhuma folha para hoje</h2>
                        <p className="text-sm text-muted-foreground mb-4">Comece criando uma nova folha de produtividade</p>
                        <Button onClick={() => setShowNovaFolhaDialog(true)} className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 h-8 text-xs">
                            <Plus className="w-3 h-3 mr-1" /> Criar Nova Folha
                        </Button>
                    </div>
                )}
            </div>

            {/* Dialog Nova Folha */}
            <Dialog open={showNovaFolhaDialog} onOpenChange={() => {
                setShowNovaFolhaDialog(false);
                setTurnoSelecionado(null);
                setNovaFolhaDescricao('');
            }}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Nova Folha de Produtividade</DialogTitle>
                    </DialogHeader>
                    
                    {!turnoSelecionado ? (
                        <div className="py-4 space-y-3">
                            <p className="text-sm text-slate-600">Selecione o turno da folha:</p>
                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    onClick={() => setTurnoSelecionado('dia')}
                                    className="p-6 border-2 border-slate-200 rounded-xl hover:border-blue-500 hover:bg-blue-50 transition-all"
                                >
                                    <div className="text-4xl mb-2">☀️</div>
                                    <p className="font-semibold text-slate-800">Folha Dia</p>
                                    <p className="text-xs text-slate-500 mt-1">08:00 - 17:00</p>
                                </button>
                                <button
                                    onClick={() => setTurnoSelecionado('noite')}
                                    className="p-6 border-2 border-slate-200 rounded-xl hover:border-blue-500 hover:bg-blue-50 transition-all"
                                >
                                    <div className="text-4xl mb-2">🌙</div>
                                    <p className="font-semibold text-slate-800">Folha Noite</p>
                                    <p className="text-xs text-slate-500 mt-1">17:00 - 02:00</p>
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="py-4">
                            <label className="text-sm font-medium text-slate-700">Descrição (opcional)</label>
                            <Input
                                value={novaFolhaDescricao}
                                onChange={(e) => setNovaFolhaDescricao(e.target.value)}
                                placeholder={`Ex: Material 18mm, Turno ${turnoSelecionado === 'noite' ? 'da noite' : 'da manhã'}...`}
                                className="mt-1"
                            />
                            <p className="text-xs text-slate-500 mt-2">
                                Folha #{folhasHoje.length + 1} do dia - Turno {turnoSelecionado === 'noite' ? 'Noite 🌙' : 'Dia ☀️'}
                            </p>
                        </div>
                    )}
                    
                    <DialogFooter>
                        {turnoSelecionado ? (
                            <>
                                <Button variant="outline" onClick={() => setTurnoSelecionado(null)}>Voltar</Button>
                                <Button 
                                    onClick={() => criarFolhaMutation.mutate({ descricao: novaFolhaDescricao, turno: turnoSelecionado })}
                                    disabled={criarFolhaMutation.isPending}
                                    className="bg-blue-600 hover:bg-blue-700"
                                >
                                    {criarFolhaMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                                    Criar Folha
                                </Button>
                            </>
                        ) : (
                            <Button variant="outline" onClick={() => setShowNovaFolhaDialog(false)}>Cancelar</Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Dialog Mesclar */}
            <Dialog open={showMesclarDialog} onOpenChange={setShowMesclarDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Mesclar Folhas do Dia</DialogTitle>
                    </DialogHeader>
                    <div className="py-4 space-y-3">
                        <p className="text-sm text-slate-600">Selecione as folhas que deseja mesclar:</p>
                        {folhasHoje.map(folha => (
                            <div key={folha.id} className="flex items-center gap-3 p-3 border rounded-lg">
                                <Checkbox
                                    checked={folhasSelecionadas.includes(folha.id)}
                                    onCheckedChange={(checked) => {
                                        if (checked) {
                                            setFolhasSelecionadas([...folhasSelecionadas, folha.id]);
                                        } else {
                                            setFolhasSelecionadas(folhasSelecionadas.filter(id => id !== folha.id));
                                        }
                                    }}
                                />
                                <div>
                                    <p className="font-medium">{folha.descricao || `Folha ${folha.numero_folha}`}</p>
                                    <p className="text-xs text-slate-500">
                                        {folha.producao?.reduce((acc, row) => acc + (row.total || 0), 0) || 0} peças
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowMesclarDialog(false)}>Cancelar</Button>
                        <Button 
                            onClick={mesclarFolhas}
                            disabled={folhasSelecionadas.length < 2}
                            className="bg-blue-600 hover:bg-blue-700"
                        >
                            <Merge className="w-4 h-4 mr-2" /> Mesclar {folhasSelecionadas.length} folhas
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <style>{`
                @media print {
                    @page { size: A4 landscape; margin: 5mm; }
                    .print\\:hidden { display: none !important; }
                    body { background: white; }
                    .min-h-screen { min-height: auto; }
                    .max-w-\\[1600px\\] { max-width: 100%; }
                    .px-4 { padding-left: 2px; padding-right: 2px; }
                    .py-6 { padding-top: 2px; padding-bottom: 2px; }
                    .p-4 { padding: 2px; }
                    .mb-4 { margin-bottom: 2px; }
                    .mt-4 { margin-top: 2px; }
                    table { font-size: 7px; width: 100%; }
                    th, td { padding: 1px 2px !important; }
                    input { font-size: 7px; height: 14px; padding: 0; border: none; background: transparent; }
                    .rounded-lg { border-radius: 2px; }
                    .text-lg { font-size: 11px; }
                    .text-sm { font-size: 8px; }
                    .text-xs { font-size: 7px; }
                    .w-12, .h-12 { width: 24px; height: 24px; }
                    .gap-3 { gap: 4px; }
                    .gap-6 { gap: 8px; }
                }
            `}</style>
                </div>
            </PullToRefresh>
        </VerificarAcesso>
    );
}