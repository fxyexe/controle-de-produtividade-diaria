import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Save, Archive, Loader2, CheckCircle, FileText, Merge, Trash2, Sparkles, BookOpen, Tv, Undo2, Upload, Beaker } from "lucide-react";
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

import TabelaProdutividade from "@/components/produtividade/TabelaProdutividade";
import CabecalhoFolha from "@/components/produtividade/CabecalhoFolha";
import RodapeFolha from "@/components/produtividade/RodapeFolha";
import ResumoProducaoPorEquipe from "@/components/produtividade/ResumoProducaoPorEquipe";
import ControlePedidos from "@/components/produtividade/ControlePedidos";
import FolhaGramaturaView from "@/components/colagem/FolhaGramaturaView";
import PullToRefresh from "@/components/PullToRefresh";
import VerificarAcesso from "@/components/VerificarAcesso";
import { useAutosave } from "@/hooks/useAutosave";
import { getHorasDia, calcularMetricasFolha } from "@/lib/calculosProducao";

const HORAS_DIA = ['08:00', '09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];
const HORAS_NOITE = ['17:00', '18:00', '19:00', '20:00', '21:00', '22:00', '23:00', '00:00', '01:00', '02:00'];
const EQUIPES_DIA = Array.from({ length: 14 }, (_, i) => String(i + 1).padStart(2, '0')).filter(eq => eq !== '13');
const EQUIPES_NOITE = Array.from({ length: 14 }, (_, i) => String(i + 15).padStart(2, '0')).filter(eq => !['23', '24'].includes(eq));

const criarProducaoVazia = (turno = 'dia', data = null) => {
    const horas = turno === 'noite' ? HORAS_NOITE : getHorasDia(data);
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
    const agora = new Date();
    const horaAtual = agora.getHours();
    const hoje = format(agora, 'yyyy-MM-dd');
    const ontem = format(new Date(agora.getTime() - 86400000), 'yyyy-MM-dd');
    // Após meia-noite e antes do turno do dia (07h), folhas da noite pertencem ao dia anterior
    const aposMeiaNoite = horaAtual >= 0 && horaAtual < 7;
    const datasParaQuery = aposMeiaNoite ? [ontem, hoje] : [hoje];

    const obterDataFolha = (turno) => {
        if (turno === 'noite' && aposMeiaNoite) return ontem;
        return hoje;
    };
    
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
    const [salvandoDrive, setSalvandoDrive] = useState(false);
    // Ação destrutiva: exclusão de folha só para IT Developer
    const [isAdminInterno, setIsAdminInterno] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('usuarioLogado') || '{}')?.tipo === 'admin';
        } catch { return false; }
    });
    const [showFecharDialog, setShowFecharDialog] = useState(false);
    const [mesclando, setMesclando] = useState(false);

    const { data: folhasHoje = [], isLoading } = useQuery({
        queryKey: ['folhas-hoje', datasParaQuery.join(',')],
        queryFn: async () => {
            // Folhas do dia + folhas reabertas do Arquivo Morto (mantêm a data original)
            const doDia = await base44.entities.FolhaProdutividade.filter({ data: { $in: datasParaQuery }, status: 'em_andamento' }, 'numero_folha');
            const reabertas = await base44.entities.FolhaProdutividade.filter({ status: 'em_andamento', reaberta: true }, 'numero_folha');
            const idsDoDia = new Set(doDia.map(f => f.id));
            return [...doDia, ...reabertas.filter(f => !idsDoDia.has(f.id))]
                .sort((a, b) => (a.numero_folha || 0) - (b.numero_folha || 0));
        },
        refetchInterval: 15000,
    });

    // Folhas do Controle de Cola (gramatura) finalizadas hoje — aparecem ao lado das folhas
    const { data: gramaturasFinalizadas = [] } = useQuery({
        queryKey: ['gramaturas-finalizadas', hoje],
        queryFn: async () => {
            const lista = await base44.entities.FolhaGramatura.filter({ data: hoje, status: 'finalizada' });
            return Array.isArray(lista) ? lista : lista?.items || [];
        },
        refetchInterval: 30000,
    });
    const [gramaturaAberta, setGramaturaAberta] = useState(null);

    // Atualização em tempo real via subscription
    useEffect(() => {
        const unsubscribe = base44.entities.FolhaProdutividade.subscribe(() => {
            queryClient.invalidateQueries({ queryKey: ['folhas-hoje'] });
        });
        return () => unsubscribe();
    }, [queryClient]);

    useEffect(() => {
        const unsubscribe = base44.entities.FolhaGramatura.subscribe(() => {
            queryClient.invalidateQueries({ queryKey: ['gramaturas-finalizadas'] });
        });
        return () => unsubscribe();
    }, [queryClient]);

    useEffect(() => {
        if (folhasHoje.length > 0 && !folhaAtual) {
            carregarFolha(folhasHoje[0]);
        }
    }, [folhasHoje]);

    const carregarFolha = (folha) => {
        setFolhaAtual(folha);
        const turnoFolha = folha.turno || 'dia';
        // Turno do dia vai sempre até 17:00
        const horasValidas = turnoFolha === 'noite' ? HORAS_NOITE : getHorasDia();
        const equipesFolha = folha.equipes || criarEquipesVazias(turnoFolha);
        const existentes = (folha.producao || []).filter(row => horasValidas.includes(row.hora));
        // Folhas antigas criadas com o turno do dia encurtado (sexta/sábado)
        // recebem as horas que faltavam, para irem até as 17:00.
        const faltando = horasValidas
            .filter(hora => !existentes.some(row => row.hora === hora))
            .map(hora => {
                const row = { hora, total: 0 };
                equipesFolha.forEach(eq => { row[`equipe${eq.numero}`] = null; });
                return row;
            });
        setProducao(
            [...existentes, ...faltando]
                .sort((a, b) => horasValidas.indexOf(a.hora) - horasValidas.indexOf(b.hora))
        );
        setEquipes(equipesFolha);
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
                data: obterDataFolha(turno),
                numero_folha: proximoNumero,
                descricao: descricao || `Folha ${proximoNumero} - ${turno === 'noite' ? 'Noite' : 'Dia'}`,
                producao: criarProducaoVazia(turno, obterDataFolha(turno)),
                equipes: criarEquipesVazias(turno),
                capa: '', retalho: '', observacoes: '',
                status: 'em_andamento',
                turno: turno,
                pedidos: []
            });
            return novaFolha;
        },
        onSuccess: (novaFolha) => {
            queryClient.invalidateQueries({ queryKey: ['folhas-hoje'] });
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
            // Folha mesclada: recalcular M³, Capa e RT com os lançamentos atuais,
        // para que novos apontamentos continuem sendo contabilizados
        let totalM3ParaSalvar = totalM3Mesclado;
        if (totalM3Mesclado) {
            const metricas = calcularMetricasFolha({ producao, equipes });
            totalM3ParaSalvar = {
                total: Object.values(metricas).reduce((a, m) => a + (m.m3 || 0), 0),
                porEquipe: Object.fromEntries(Object.entries(metricas).map(([eq, m]) => [eq, m.m3 || 0])),
                capaPorEquipe: Object.fromEntries(Object.entries(metricas).map(([eq, m]) => [eq, m.capa || 0])),
                rtPorEquipe: Object.fromEntries(Object.entries(metricas).map(([eq, m]) => [eq, m.rt || 0]))
            };
            setTotalM3Mesclado(totalM3ParaSalvar);
        }

            await base44.entities.FolhaProdutividade.update(folhaAtual.id, {
                producao, 
                equipes, 
                capa, 
                retalho, 
                observacoes, 
                qualidade, 
                contrato, 
                totalM3Mesclado: totalM3ParaSalvar,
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
            queryClient.invalidateQueries({ queryKey: ['folhas-hoje'] });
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
            queryClient.invalidateQueries({ queryKey: ['folhas-hoje'] });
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

        // Não permitir mesclar folhas de turnos diferentes (ex: Dia + Noite na mesma seleção)
        const turnosSelecionados = new Set(folhasParaMesclar.map(f => f.turno || 'dia'));
        if (turnosSelecionados.size > 1) {
            toast.error('Não é possível mesclar folhas de turnos diferentes. Selecione apenas folhas do Dia ou apenas da Noite.');
            return;
        }

        // Mesclar produção (somar valores) - usar turno da primeira folha
        const turnoBase = folhasParaMesclar[0].turno || 'dia';
        const producaoMesclada = criarProducaoVazia(turnoBase, folhasParaMesclar[0].data);
        const idxPorHora = {};
        producaoMesclada.forEach((row, idx) => { idxPorHora[row.hora] = idx; });

        // Mesclar equipes - usar a última configuração de cada equipe
        const equipesMescladas = criarEquipesVazias(turnoBase);
        const equipesArray = turnoBase === 'noite' ? EQUIPES_NOITE : EQUIPES_DIA;

        // Índice de horas de cada folha (para resolver o material por hora)
        const idxHoraPorFolha = new Map();
        folhasParaMesclar.forEach(folha => {
            const mapa = {};
            (folha.producao || []).forEach((row, i) => { if (row?.hora) mapa[row.hora] = i; });
            idxHoraPorFolha.set(folha.id, mapa);
        });

        // Para cada hora/equipe do dia mesclado, guardar a última folha que lançou peças
        // (a folha mais recente define o material daquela hora)
        const folhaResponsavel = {};
        folhasParaMesclar.forEach(folha => {
            if (folha.producao) {
                const folhaEquipes = folha.turno === 'noite' ? EQUIPES_NOITE : EQUIPES_DIA;
                folha.producao.forEach(row => {
                    const idx = idxPorHora[row.hora];
                    if (idx === undefined) return;
                    folhaEquipes.forEach(eq => {
                        const key = `equipe${eq}`;
                        const val = row[key];
                        if (val && !isNaN(val) && val > 0) {
                            // Somar produção
                            producaoMesclada[idx][key] = (producaoMesclada[idx][key] || 0) + val;
                            folhaResponsavel[`${idx}:${eq}`] = folha;
                        }
                    });
                });
            }
        });

        // Resolver o material em uso por uma equipe numa hora de UMA folha,
        // respeitando as mudanças de material marcadas dentro da própria folha
        const materialDaFolhaNaHora = (folha, eq, horaIdxNaFolha) => {
            const rows = folha.producao || [];
            for (let i = horaIdxNaFolha; i >= 0; i--) {
                const m = rows[i]?.mudancasEquipes?.[eq];
                if (m?.dimensao) {
                    return { espessura: m.espessura, dimensao: m.dimensao, qualidade: m.qualidade || '', contrato: m.contrato || '' };
                }
            }
            // Nenhuma mudança marcada até essa hora: material inicial da folha.
            // Se houve mudanças depois, o material inicial vem do materialAnterior da primeira mudança.
            const primeiraMudanca = rows.find(r => r.mudancasEquipes?.[eq])?.mudancasEquipes?.[eq];
            if (primeiraMudanca?.materialAnterior?.dimensao) {
                return primeiraMudanca.materialAnterior;
            }
            const config = folha.equipes?.find(e => e.numero === eq);
            if (config?.dimensao) {
                return { espessura: config.espessura_mm, dimensao: config.dimensao, qualidade: config.qualidade || '', contrato: config.contrato || '' };
            }
            return null;
        };

        const chaveMaterial = (m) => `${m.espessura}x${m.dimensao}|${m.qualidade || ''}|${m.contrato || ''}`;

        // Primeiro e último material de cada equipe no dia mesclado + mudanças por hora
        const primeiroMaterial = {};
        const ultimoMaterial = {};
        equipesArray.forEach(eq => {
            let materialPrecedente = null;
            producaoMesclada.forEach((row, idx) => {
                const folha = folhaResponsavel[`${idx}:${eq}`];
                if (!folha) return;
                const horaIdxNaFolha = idxHoraPorFolha.get(folha.id)?.[row.hora];
                if (horaIdxNaFolha === undefined) return;
                const material = materialDaFolhaNaHora(folha, eq, horaIdxNaFolha);
                if (!material) return;
                if (!primeiroMaterial[eq]) primeiroMaterial[eq] = material;
                if (materialPrecedente && chaveMaterial(material) !== chaveMaterial(materialPrecedente)) {
                    // Mudança de material detectada nessa hora
                    if (!row.mudancasEquipes) row.mudancasEquipes = {};
                    row.mudancasEquipes[eq] = { ...material, materialAnterior: { ...materialPrecedente } };
                }
                materialPrecedente = material;
                ultimoMaterial[eq] = material;
            });
        });

        // Para cada equipe, usar o primeiro material do dia mesclado (coluna DIMENSÃO)
        // E preservar os períodos de retalho
        equipesArray.forEach((eqNum, idx) => {
            const material = primeiroMaterial[eqNum];
            if (material) {
                // Buscar períodos de retalho da primeira folha que tinha essa equipe
                let periodosRetalho = [];
                for (const folha of folhasParaMesclar) {
                    const configFolha = folha.equipes?.find(e => e.numero === eqNum);
                    if (configFolha && configFolha.periodos_retalho) {
                        periodosRetalho = configFolha.periodos_retalho;
                        break; // Usar períodos da primeira folha que tinha essa equipe
                    }
                }

                // Camadas: usar a primeira configuração que tiver valor definido
                let camadasEq = 0;
                for (const folha of folhasParaMesclar) {
                    const c = folha.equipes?.find(e => e.numero === eqNum);
                    if (c && Number(c.camadas) > 0) {
                        camadasEq = Number(c.camadas);
                        break;
                    }
                }

                equipesMescladas[idx] = {
                    numero: eqNum,
                    dimensao: material.dimensao,
                    espessura_mm: material.espessura,
                    largura_mm: parseInt(material.dimensao.split('x')[1]) || 0,
                    comprimento_mm: parseInt(material.dimensao.split('x')[2]) || 0,
                    qualidade: material.qualidade,
                    contrato: material.contrato,
                    camadas: camadasEq,
                    periodos_retalho: periodosRetalho
                };
            }
        });

        // Folha nova com material diferente mas ainda sem peças lançadas:
        // marcar a mudança na hora seguinte à última hora com produção do dia
        equipesArray.forEach(eq => {
            let folhaConfig = null;
            for (let i = folhasParaMesclar.length - 1; i >= 0; i--) {
                const c = folhasParaMesclar[i].equipes?.find(e => e.numero === eq);
                if (c?.dimensao) { folhaConfig = { folha: folhasParaMesclar[i], config: c }; break; }
            }
            if (!folhaConfig) return;

            // Material atual dessa folha (sua última mudança marcada ou config)
            const rows = folhaConfig.folha.producao || [];
            let materialAtual = null;
            for (let i = rows.length - 1; i >= 0; i--) {
                const m = rows[i]?.mudancasEquipes?.[eq];
                if (m?.dimensao) {
                    materialAtual = { espessura: m.espessura, dimensao: m.dimensao, qualidade: m.qualidade || '', contrato: m.contrato || '' };
                    break;
                }
            }
            if (!materialAtual) {
                materialAtual = { espessura: folhaConfig.config.espessura_mm, dimensao: folhaConfig.config.dimensao, qualidade: folhaConfig.config.qualidade || '', contrato: folhaConfig.config.contrato || '' };
            }

            // Se essa folha já lançou peças para a equipe, a linha do tempo já cobre
            const produziu = rows.some(r => (r[`equipe${eq}`] || 0) > 0);
            if (produziu) return;

            if (!primeiroMaterial[eq]) {
                // Nenhuma peça da equipe no dia: manter o material configurado
                primeiroMaterial[eq] = materialAtual;
                const idxEq = equipesMescladas.findIndex(e => e.numero === eq);
                if (idxEq !== -1) {
                    equipesMescladas[idxEq] = {
                        ...equipesMescladas[idxEq],
                        dimensao: materialAtual.dimensao,
                        espessura_mm: materialAtual.espessura,
                        largura_mm: parseInt(materialAtual.dimensao.split('x')[1]) || 0,
                        comprimento_mm: parseInt(materialAtual.dimensao.split('x')[2]) || 0,
                        qualidade: materialAtual.qualidade,
                        contrato: materialAtual.contrato
                    };
                }
                return;
            }
            if (ultimoMaterial[eq] && chaveMaterial(materialAtual) !== chaveMaterial(ultimoMaterial[eq])) {
                let ultimoIdxComPecas = -1;
                producaoMesclada.forEach((row, idx) => {
                    if (equipesArray.some(eqX => (row[`equipe${eqX}`] || 0) > 0)) ultimoIdxComPecas = idx;
                });
                const idxMarcador = ultimoIdxComPecas + 1;
                if (idxMarcador > 0 && idxMarcador < producaoMesclada.length) {
                    const row = producaoMesclada[idxMarcador];
                    if (!row.mudancasEquipes) row.mudancasEquipes = {};
                    row.mudancasEquipes[eq] = { ...materialAtual, materialAnterior: { ...ultimoMaterial[eq] } };
                    ultimoMaterial[eq] = materialAtual;
                }
            }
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

                // Calcular M³ considerando mudanças de material (segmentos)
                let m3 = 0;
                let matAtual = config;
                let pecasSeg = 0;
                (folha.producao || []).forEach(row => {
                    const qtd = row[`equipe${eqNum}`] || 0;
                    if (row.mudancasEquipes && row.mudancasEquipes[eqNum]) {
                        if (pecasSeg > 0 && matAtual?.espessura_mm && matAtual?.largura_mm && matAtual?.comprimento_mm) {
                            m3 += pecasSeg * (matAtual.espessura_mm / 1000) * (matAtual.largura_mm / 1000) * (matAtual.comprimento_mm / 1000);
                        }
                        const mudanca = row.mudancasEquipes[eqNum];
                        matAtual = { espessura_mm: mudanca.espessura, largura_mm: parseInt(mudanca.dimensao?.split('x')[1]) || 0, comprimento_mm: parseInt(mudanca.dimensao?.split('x')[2]) || 0 };
                        pecasSeg = qtd;
                    } else {
                        pecasSeg += qtd;
                    }
                });
                if (pecasSeg > 0 && matAtual?.espessura_mm && matAtual?.largura_mm && matAtual?.comprimento_mm) {
                    m3 += pecasSeg * (matAtual.espessura_mm / 1000) * (matAtual.largura_mm / 1000) * (matAtual.comprimento_mm / 1000);
                }

                if (m3 > 0) {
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
        setMesclando(true);
        try {
            const proximoNumero = folhasHoje.length + 1;
            const dataMesclada = folhasParaMesclar[0]?.data || hoje;
            // Se a data da mesclada ficou fora da janela visível do dia (ex.: folhas
            // reabertas do Arquivo Morto), marcar como reaberta para permanecer no
            // Controle de Produção até ser fechada — senão ela "sumia" após a mesclagem.
            const manterVisivel = folhasParaMesclar.some(f => f.reaberta) || !datasParaQuery.includes(dataMesclada);
            const novaFolhaMesclada = await base44.entities.FolhaProdutividade.create({
                data: dataMesclada,
                reaberta: manterVisivel,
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
                turno: turnoBase,
                folhas_originais: folhasParaMesclar.map(f => f.id),
                totalM3Mesclado: { total: totalM3Somado, porEquipe: m3PorEquipe, capaPorEquipe, rtPorEquipe },
                pedidos: pedidosMesclados,
                // Backup completo das folhas originais (permite desfazer a mescla)
                folhas_backup: folhasParaMesclar.map(f => {
                    const { id, created_date, updated_date, created_by_id, ...resto } = f;
                    return resto;
                })
            });

            // Excluir as folhas originais — a mesclada já contém a soma de todas elas.
            // Se permanecessem abertas, poderiam ser mescladas novamente e a produção
            // seria somada outra vez (duplicando os valores). Igual ao resultado do turno do dia.
            for (const f of folhasParaMesclar) {
                await base44.entities.FolhaProdutividade.delete(f.id);
            }

            queryClient.invalidateQueries(['folhas-hoje']);
            carregarFolha(novaFolhaMesclada);
            setShowMesclarDialog(false);
            setFolhasSelecionadas([]);
            toast.success('Folhas mescladas e nova folha criada!');
        } catch (err) {
            console.error('Erro ao mesclar folhas:', err);
            toast.error('Erro ao mesclar folhas: ' + (err.message || 'tente novamente'));
        } finally {
            setMesclando(false);
        }
    };

    // Voltar Mescla: recria as folhas originais (do backup) e exclui a mesclada
    const desmesclarMutation = useMutation({
        mutationFn: async () => {
            const backup = folhaAtual?.folhas_backup || [];
            if (backup.length === 0) throw new Error('Backup das folhas originais não encontrado');
            const restauradas = await base44.entities.FolhaProdutividade.bulkCreate(backup);
            await base44.entities.FolhaProdutividade.delete(folhaAtual.id);
            return restauradas;
        },
        onSuccess: (restauradas) => {
            queryClient.invalidateQueries(['folhas-hoje']);
            carregarFolha(restauradas?.[0] || null);
            setFolhasSelecionadas([]);
            toast.success('Mescla desfeita! As folhas originais voltaram como estavam.');
        },
        onError: (err) => {
            console.error('Erro ao desfazer mescla:', err);
            toast.error('Erro ao desfazer mescla: ' + (err.message || 'tente novamente'));
        }
    });

    const handleUpdateProducao = (newProducao) => {
        setProducao(newProducao);
        setHasChanges(true);
    };

    // O relatório usa dados completos, com texto e tabelas nativos, sem fotografia da tela.
    const salvarPdfNoDrive = async (folha) => {
        if (!folha?.id) throw new Error('Nenhuma folha selecionada para exportar.');
        const gerado = await base44.functions.invoke('gerarPdfProdutividade', {
            folhaId: folha.id,
            dados: {
                descricao: folha.descricao || '',
                qualidade: folha.qualidade || '',
                contrato: folha.contrato || '',
                capa: folha.capa || '',
                retalho: folha.retalho || '',
                observacoes: folha.observacoes || '',
                equipes: folha.equipes || [],
                producao: folha.producao || [],
                totalM3Mesclado: folha.totalM3Mesclado || null,
            },
        });
        const base64 = gerado?.data?.pdfBase64;
        if (!base64) throw new Error(gerado?.data?.error || 'O PDF não foi gerado. Nenhum arquivo foi enviado.');
        // Nome do arquivo e pasta são definidos pelo backend a partir da folha.
        const loginInterno = JSON.parse(localStorage.getItem('usuarioLogado') || '{}');
        const res = await base44.functions.invoke('salvarPdfNoDrive', {
            setor: 'producao',
            folhaId: folha.id,
            pdfBase64: base64,
            loginUsuarioId: loginInterno?.id,
            sessaoToken: loginInterno?.sessao_token,
        });
        if (!res?.data?.ok || !res?.data?.arquivo?.id) throw new Error(res?.data?.error || 'O armazenamento não confirmou o recebimento do PDF.');
        return res.data;
    };

    const handleSalvarNoDrive = async () => {
        if (salvandoDrive || !folhaAtual) return;
        setSalvandoDrive(true);
        try {
            await salvarPdfNoDrive({ ...folhaAtual, producao, equipes, capa, retalho, observacoes, qualidade, contrato });
            toast.success('PDF salvo no Google Drive!');
        } catch (e) {
            toast.error('Erro ao salvar no Drive: ' + (e?.response?.data?.error || e?.message || String(e)));
        } finally {
            setSalvandoDrive(false);
        }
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

    // Autosave: salva automaticamente 2 minutos após a última alteração
    useAutosave(() => salvarMutation.mutateAsync(), hasChanges && !!folhaAtual, 120000);

    const fecharFolha = async () => {
        setShowFecharDialog(false);
        setFechando(true);
        try {
            const turnoAtual = folhaAtual.turno || 'dia';
            const equipesArray = turnoAtual === 'noite' ? EQUIPES_NOITE : EQUIPES_DIA;

            // --- GERAR FOLHA DE COLAGEM ---
            const itensAgrupados = {};
            equipesArray.forEach(eqNum => {
                const config = equipes.find(e => e.numero === eqNum);
                if (!config) return;

                // Determinar material inicial: se há mudanças para esta equipe,
                // a primeira mudança contém o materialAnterior (salvo quando operador marcou a mudança)
                const primeiraMudancaRow = producao.find(row => row.mudancasEquipes && row.mudancasEquipes[eqNum]);
                const primeiraMudanca = primeiraMudancaRow?.mudancasEquipes?.[eqNum];
                
                let materialInicial;
                if (primeiraMudanca?.materialAnterior) {
                    // Usar o material anterior salvo na mudança — este é o material REAL antes da troca
                    const ma = primeiraMudanca.materialAnterior;
                    materialInicial = {
                        espessura: ma.espessura,
                        largura: parseInt(ma.dimensao?.split('x')[1]) || 0,
                        comprimento: parseInt(ma.dimensao?.split('x')[2]) || 0,
                        contrato: ma.contrato || 'S/N'
                    };
                } else {
                    // Sem materialAnterior salvo: usar config (material atual da equipe)
                    materialInicial = {
                        espessura: config.espessura_mm,
                        largura: config.largura_mm,
                        comprimento: config.comprimento_mm,
                        contrato: config.contrato || contrato || 'S/N'
                    };
                }

                let materialAtual = materialInicial;
                let pecas = 0;

                producao.forEach(row => {
                    const qtd = row[`equipe${eqNum}`] || 0;
                    if (row.mudancasEquipes && row.mudancasEquipes[eqNum]) {
                        // Fechar segmento anterior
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

                // Fechar último segmento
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
                // Upsert: atualiza se já existe (evita duplicatas e corrige dados corrompidos)
                const colagemExistente = await base44.entities.FolhaColagem.filter({ folha_produtividade_id: folhaAtual.id });
                if (colagemExistente.length > 0) {
                    await base44.entities.FolhaColagem.update(colagemExistente[0].id, {
                        turno: turnoAtual,
                        itens: itensColagem,
                        total_m3: itensColagem.reduce((acc, i) => acc + i.m3, 0),
                    });
                } else {
                    await base44.entities.FolhaColagem.create({
                        data: folhaAtual.data,
                        turno: turnoAtual,
                        itens: itensColagem,
                        total_m3: itensColagem.reduce((acc, i) => acc + i.m3, 0),
                        folha_produtividade_id: folhaAtual.id
                    });
                }
            }

            // --- CALCULAR M³, CAPA E RT ---
            // Calcula sempre a partir dos lançamentos atuais (inclui folhas
            // mescladas, que continuam recebendo novos apontamentos)
            let m3PorEquipe = {};
            let capaPorEquipe = {};
            let rtPorEquipe = {};
            {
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
                    if (!config) return;
                    let totalM3Eq = 0;

                    // Usar mesmo materialInicial da geração de colagem
                    const primeiraMudancaRowM3 = producao.find(row => row.mudancasEquipes && row.mudancasEquipes[eqNum]);
                    const primeiraMudancaM3 = primeiraMudancaRowM3?.mudancasEquipes?.[eqNum];
                    let matAtual;
                    if (primeiraMudancaM3?.materialAnterior) {
                        const ma = primeiraMudancaM3.materialAnterior;
                        matAtual = { espessura_mm: ma.espessura, largura_mm: parseInt(ma.dimensao?.split('x')[1]) || 0, comprimento_mm: parseInt(ma.dimensao?.split('x')[2]) || 0 };
                    } else {
                        matAtual = { espessura_mm: config.espessura_mm, largura_mm: config.largura_mm, comprimento_mm: config.comprimento_mm };
                    }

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
            const totalM3Mesclado = {
                total: Object.values(m3PorEquipe).reduce((a, b) => a + b, 0),
                porEquipe: m3PorEquipe,
                capaPorEquipe,
                rtPorEquipe
            };
            await base44.entities.FolhaProdutividade.update(folhaAtual.id, {
                status: 'finalizada',
                producao,
                equipes,
                capa,
                retalho,
                observacoes,
                qualidade,
                contrato,
                turno: turnoAtual,
                totalM3Mesclado,
                pedidos
            });

            queryClient.invalidateQueries({ queryKey: ['folhas-hoje'] });
            setFolhaAtual(null);
            toast.success('Folha fechada com sucesso!');
            try {
                await salvarPdfNoDrive({ ...folhaAtual, status: 'finalizada', producao, equipes, capa, retalho, observacoes, qualidade, contrato, turno: turnoAtual, totalM3Mesclado, pedidos });
                toast.success('PDF salvo no Google Drive!');
            } catch (e) {
                console.error('Erro ao salvar PDF no Drive:', e);
                toast.error('Folha fechada, mas o PDF não foi salvo no Drive: ' + (e?.response?.data?.error || e?.message || String(e)));
            }
        } catch (err) {
            console.error('Erro ao fechar folha:', err);
            toast.error('Erro ao fechar: ' + err.message);
        } finally {
            setFechando(false);
        }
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
                                            {folhaAtual?.folhas_backup?.length > 0 && (
                                                <Button
                                                    onClick={() => {
                                                        if (confirm('Desfazer a mescla? As folhas originais voltam exatamente como estavam antes e a folha mesclada é excluída. Lançamentos feitos na folha mesclada serão descartados.')) {
                                                            desmesclarMutation.mutate();
                                                        }
                                                    }}
                                                    disabled={desmesclarMutation.isPending}
                                                    variant="outline"
                                                    className="h-8 text-xs border-purple-200 text-purple-700 hover:bg-purple-50"
                                                >
                                                    {desmesclarMutation.isPending ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Undo2 className="w-3 h-3 mr-1" />}
                                                    Voltar Mescla
                                                </Button>
                                            )}
                                            <Button
                                                className="h-8 text-xs border-orange-300 text-orange-700 hover:bg-orange-50"
                                                disabled={fechando}
                                                onClick={() => setShowFecharDialog(true)}
                                                variant="outline"
                                            >
                                                {fechando ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Archive className="w-3 h-3 mr-1" />}
                                                {fechando ? 'Fechando...' : 'Fechar'}
                                            </Button>
                                            <Button
                                                onClick={handleSalvarNoDrive}
                                                disabled={salvandoDrive}
                                                variant="outline"
                                                className="h-8 text-xs border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                                            >
                                                {salvandoDrive ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Upload className="w-3 h-3 mr-1" />}
                                                {salvandoDrive ? 'Enviando...' : 'Salvar no Drive'}
                                            </Button>
                                        </>
                                    )}
                                    <Link to={createPageUrl('DashboardFabrica')}>
                                        <Button variant="outline" className="h-8 text-xs border-amber-300 text-amber-700 hover:bg-amber-50">
                                            <Tv className="w-3 h-3 mr-1" /> Dashboard Fábrica
                                        </Button>
                                    </Link>
                                    <Link to={createPageUrl('ManualColagem')}>
                                        <Button variant="outline" className="h-8 text-xs border-purple-200 text-purple-700 hover:bg-purple-50">
                                            <BookOpen className="w-3 h-3 mr-1" /> Manual
                                        </Button>
                                    </Link>
                                </div>
                            </div>

                            {/* Tabs das folhas do dia + folhas do Controle de Cola finalizadas */}
                            {(folhasHoje.length > 0 || gramaturasFinalizadas.length > 0) && (
                                <div className="flex gap-2 mt-3 overflow-x-auto pb-2">
                                    {folhasHoje.map(folha => (
                                        <button
                                            key={folha.id}
                                            onClick={() => carregarFolha(folha)}
                                            className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-200 ${
                                                folhaAtual?.id === folha.id
                                                    ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md'
                                                    : folha.data !== hoje
                                                        ? 'bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100'
                                                        : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200 hover:border-blue-200'
                                            }`}
                                        >
                                            <FileText className="w-3 h-3" />
                                            {folha.data !== hoje && <span className="text-[10px] opacity-75">{format(new Date(folha.data + 'T12:00:00'), 'dd/MM')} · </span>}
                                            {folha.descricao || `Folha ${folha.numero_folha}`}
                                        </button>
                                    ))}

                                    {gramaturasFinalizadas.map(folha => (
                                        <button
                                            key={folha.id}
                                            onClick={() => setGramaturaAberta(folha)}
                                            title="Folha do Controle de Cola finalizada"
                                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all duration-200 bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100"
                                        >
                                            <Beaker className="w-3 h-3" />
                                            Cola · {folha.turno === 'noite' ? 'Noite' : 'Dia'}
                                            {folha.responsavel ? ` · ${folha.responsavel}` : ''}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

            {/* Conteúdo */}
            <div className="px-4 py-4">
                {folhaAtual ? (
                    <div id="folha-producao-print">
                            {isAdminInterno && (
                                <div className="flex items-center justify-end mb-2 print:hidden">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="text-red-500 hover:text-red-700 hover:bg-red-50 h-7 text-xs"
                                        onClick={() => {
                                            if (confirm('Tem certeza que deseja excluir esta folha? Esta ação apaga os lançamentos — prefira FECHAR a folha, que arquiva sem perder dados.')) {
                                                excluirFolhaMutation.mutate(folhaAtual.id);
                                            }
                                        }}
                                    >
                                        <Trash2 className="w-3 h-3 mr-1" /> Excluir
                                    </Button>
                                </div>
                            )}
                            
                            <CabecalhoFolha data={folhaAtual.data} descricao={folhaAtual.descricao} />

                            <div className="bg-white border border-gray-300 rounded p-2 overflow-hidden">
                                <TabelaProdutividade
                                    producao={producao}
                                    equipes={equipes}
                                    onUpdateProducao={handleUpdateProducao}
                                    onUpdateEquipe={handleUpdateEquipe}
                                    totalM3Fixo={null}
                                    dataFolha={folhaAtual.data}
                                    folhaAtualId={folhaAtual.id}
                                />
                            </div>

                            <div id="resumo-producao">
                                <ResumoProducaoPorEquipe producao={producao} equipes={equipes} totalM3Mesclado={totalM3Mesclado} />
                            </div>

                            <div id="controle-pedidos">
                            <ControlePedidos 
                                pedidos={pedidos}
                                onUpdatePedidos={handleUpdatePedidos}
                                producao={producao}
                                equipes={equipes}
                                dataFolha={folhaAtual.data}
                            />
                            </div>
                    </div>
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

            {/* Dialog Confirmar Fechar */}
            <Dialog open={showFecharDialog} onOpenChange={setShowFecharDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Fechar Folha de Produção</DialogTitle>
                    </DialogHeader>
                    <p className="text-sm text-slate-600 py-2">
                        Fechar esta folha? Ela será movida para o arquivo morto e será gerada a folha de colagem.
                    </p>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowFecharDialog(false)}>Cancelar</Button>
                        <Button onClick={fecharFolha} className="bg-orange-600 hover:bg-orange-700">
                            <Archive className="w-4 h-4 mr-2" /> Confirmar Fechamento
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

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
                                    <p className="font-medium">
                                        {folha.turno === 'noite' ? '🌙' : '☀️'} {folha.descricao || `Folha ${folha.numero_folha}`}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        {folha.producao?.reduce((acc, row) => acc + (row.total || 0), 0) || 0} peças
                                        {folha.descricao?.startsWith('MESCLADO') ? ' • já mesclada' : ''}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowMesclarDialog(false)}>Cancelar</Button>
                        <Button 
                            onClick={mesclarFolhas}
                            disabled={folhasSelecionadas.length < 2 || mesclando}
                            className="bg-blue-600 hover:bg-blue-700"
                        >
                            {mesclando ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Merge className="w-4 h-4 mr-2" />}
                            {mesclando ? 'Mesclando...' : `Mesclar ${folhasSelecionadas.length} folhas`}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Folha do Controle de Cola finalizada */}
            <Dialog open={!!gramaturaAberta} onOpenChange={() => setGramaturaAberta(null)}>
                <DialogContent className="max-w-[96vw] w-[96vw] max-h-[92vh] overflow-auto">
                    <DialogHeader>
                        <DialogTitle>Controle de Cola — Folha Finalizada</DialogTitle>
                    </DialogHeader>
                    {gramaturaAberta && <FolhaGramaturaView folha={gramaturaAberta} />}
                </DialogContent>
            </Dialog>

            <style>{`
                @media print {
                    @page {
                        size: A4 landscape;
                        margin: 8mm 6mm;
                    }

                    * {
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }

                    body, html {
                        background: white !important;
                        width: 100%;
                    }

                    /* Ocultar tudo que não é impressão */
                    .print\\:hidden,
                    header,
                    nav,
                    aside,
                    [data-sidebar],
                    .sticky { display: none !important; }

                    /* Reset layout */
                    .min-h-screen { min-height: auto !important; }
                    .px-4, .px-6 { padding-left: 0 !important; padding-right: 0 !important; }
                    .py-4, .py-6 { padding-top: 0 !important; padding-bottom: 0 !important; }
                    .mb-4, .mt-4, .mb-6, .mt-6 { margin-bottom: 3px !important; margin-top: 3px !important; }
                    .gap-4, .gap-3 { gap: 3px !important; }

                    /* Cabeçalho da folha */
                    .bg-gradient-to-r, .bg-gradient-to-br { background: white !important; }
                    .rounded-xl, .rounded-lg { border-radius: 2px !important; }
                    .shadow-sm, .shadow { box-shadow: none !important; }
                    .border { border: 0.5px solid #555 !important; }
                    .border-slate-200 { border-color: #aaa !important; }

                    /* Cabeçalho: empresa + data lado a lado compacto */
                    .bg-gradient-to-r.from-white.to-blue-50\\/50 {
                        padding: 4px 6px !important;
                        margin-bottom: 4px !important;
                    }
                    .h-16 { height: 36px !important; }

                    /* Tabela principal */
                    table {
                        font-size: 7px !important;
                        width: 100% !important;
                        border-collapse: collapse !important;
                        table-layout: fixed !important;
                    }

                    th, td {
                        padding: 1px 2px !important;
                        font-size: 7px !important;
                        line-height: 1.2 !important;
                        word-break: break-word !important;
                        border: 0.5px solid #555 !important;
                    }

                    /* Inputs dentro da tabela */
                    input[type="number"], input {
                        font-size: 7px !important;
                        height: 14px !important;
                        padding: 0 1px !important;
                        border: none !important;
                        background: transparent !important;
                        text-align: center !important;
                        width: 100% !important;
                    }

                    /* Cabeçalhos da tabela — fundo cinza claro p/ P&B */
                    thead tr:nth-child(1) th { background: #f0f0f0 !important; color: #000 !important; }
                    thead tr:nth-child(2) th { background: #f5f5f5 !important; color: #000 !important; }
                    thead tr:nth-child(3) th { background: #e8e8e8 !important; color: #000 !important; font-weight: bold !important; }

                    /* Linhas zebradas — leve */
                    tbody tr:nth-child(even) td { background: #fafafa !important; }
                    tbody tr:nth-child(odd) td { background: white !important; }

                    /* Linha TOTAL */
                    .bg-slate-200 td { background: #e0e0e0 !important; color: #000 !important; font-weight: bold !important; }

                    /* Linha TOTAL M³ */
                    .bg-green-100 td { background: #ececec !important; color: #000 !important; font-weight: bold !important; }
                    .bg-green-600 { background: #555 !important; color: white !important; }

                    /* Linha Capa */
                    .bg-blue-100 td { background: #f0f0f0 !important; color: #000 !important; }
                    .bg-blue-600 { background: #333 !important; color: white !important; }

                    /* Linha RT */
                    .bg-purple-100 td { background: #eeeeee !important; color: #000 !important; }
                    .bg-purple-600 { background: #444 !important; color: white !important; }

                    /* Linha de mudança de material */
                    .bg-gradient-to-r.from-orange-100 td,
                    tr.bg-gradient-to-r td {
                        background: #e8e8e8 !important;
                        color: #000 !important;
                        font-weight: bold !important;
                        border: 0.5px solid #666 !important;
                    }

                    /* Rodapé da folha */
                    .bg-white.border.border-slate-200.rounded-lg {
                        padding: 4px 6px !important;
                        margin-top: 4px !important;
                    }

                    /* Resumo por equipe — ocultar na impressão (ocupa muita área) */
                    #resumo-producao { display: none !important; }

                    /* Controle de pedidos — ocultar na impressão */
                    #controle-pedidos { display: none !important; }

                    /* Textos coloridos → preto */
                    .text-blue-600, .text-blue-700, .text-blue-800,
                    .text-green-600, .text-green-700, .text-green-800,
                    .text-purple-600, .text-purple-700, .text-purple-800,
                    .text-orange-600, .text-orange-800,
                    .text-slate-500, .text-slate-600, .text-slate-700 {
                        color: #000 !important;
                    }

                    .text-white { color: white !important; }

                    /* Botões e ícones ocultos */
                    button svg, button .lucide { display: none !important; }
                    .hover\\:bg-blue-100, .hover\\:bg-amber-100 { background: transparent !important; }

                    /* Tamanhos de texto */
                    .text-xl { font-size: 11px !important; }
                    .text-lg { font-size: 9px !important; }
                    .text-sm { font-size: 7px !important; }
                    .text-xs { font-size: 6.5px !important; }
                    .text-\\[10px\\] { font-size: 6px !important; }

                    /* Overflow visível para tabela não cortar */
                    .overflow-x-auto, .overflow-hidden { overflow: visible !important; }

                    /* Forçar tudo numa página só */
                    #folha-producao-print {
                        page-break-inside: avoid;
                        width: 100% !important;
                    }
                }
            `}</style>
                </div>
            </PullToRefresh>
        </VerificarAcesso>
    );
}