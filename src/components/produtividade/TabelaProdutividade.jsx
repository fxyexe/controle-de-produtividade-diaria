import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import TabelaProdutividadeMobile from './TabelaProdutividadeMobile';
import { Pencil, X, Check, Package } from "lucide-react";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';
import { getHorasDia } from '@/lib/calculosProducao';

export default function TabelaProdutividade({ 
    producao, 
    equipes,
    onUpdateProducao, 
    onUpdateEquipe,
    readOnly = false,
    totalM3Fixo = null,
    dataFolha = null,
    folhaAtualId = null
}) {
    // Detectar horas e equipes do array de produção
    const HORAS = producao.map(row => row.hora);
    // Fim do turno do dia conforme o dia da semana (sex 16:00, sáb 12:00)
    const isNoite = HORAS.includes('18:00') || HORAS.includes('23:00');
    const HORAS_VALIDAS = isNoite ? HORAS : HORAS.filter(h => getHorasDia(dataFolha).includes(h));
    const EQUIPES = equipes.map(eq => eq.numero);
    const [editandoEquipe, setEditandoEquipe] = useState(null);
    const [editandoProduto, setEditandoProduto] = useState(null);
    const [editandoInsumo, setEditandoInsumo] = useState(null);
    const [dimensaoTemp, setDimensaoTemp] = useState({ espessura: '', largura: '', comprimento: '' });
    const [produtoTemp, setProdutoTemp] = useState({ qualidade: '', contrato: '' });
    const [insumoTemp, setInsumoTemp] = useState({ periodos: [{ inicio: '', fim: '' }] });
    const [marcandoMudanca, setMarcandoMudanca] = useState(null);
    const [equipesComMudanca, setEquipesComMudanca] = useState([]);
    const [editandoMudanca, setEditandoMudanca] = useState(null); // { horaIdx, eq }
    const [mudancaTemp, setMudancaTemp] = useState(null);
    const [anteriorTemp, setAnteriorTemp] = useState(null);
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    const conflictTimerRef = useRef(null);

    const validarConflito = useCallback(async (horaIdx, equipeKey, numValue) => {
        if (!numValue || numValue <= 0 || !dataFolha || !folhaAtualId) return;
        const equipeNum = equipeKey.replace('equipe', '');
        const hora = producao[horaIdx]?.hora;
        const configAtual = getEquipeConfig(equipeNum);
        try {
            const folhasDoDia = await base44.entities.FolhaProdutividade.filter({ data: dataFolha, status: 'em_andamento' });
            const outrasFolhas = folhasDoDia.filter(f => f.id !== folhaAtualId);
            for (const folha of outrasFolhas) {
                if (!folha.producao || !folha.equipes) continue;
                const rowNaOutra = folha.producao.find(r => r.hora === hora);
                if (!rowNaOutra) continue;
                const qtdNaOutra = rowNaOutra[equipeKey];
                if (qtdNaOutra && !isNaN(qtdNaOutra) && qtdNaOutra > 0) {
                    const configNaOutra = folha.equipes.find(e => e.numero === equipeNum);
                    const materialAtual = `${configAtual.espessura_mm}x${configAtual.largura_mm}x${configAtual.comprimento_mm}`;
                    const materialOutraFolha = configNaOutra ? `${configNaOutra.espessura_mm}x${configNaOutra.largura_mm}x${configNaOutra.comprimento_mm}` : '';
                    if (materialAtual !== materialOutraFolha) {
                        toast.error(`⚠️ CONFLITO: Na ${folha.descricao || 'Folha ' + folha.numero_folha} já existe ${qtdNaOutra} peças de ${configNaOutra?.dimensao || 'outro material'} às ${hora} na Equipe ${equipeNum}!`, { duration: 6000 });
                    }
                }
            }
        } catch (err) {
            console.error('Erro ao validar conflito:', err);
        }
    }, [dataFolha, folhaAtualId, producao, equipes]);

    if (isMobile) {
        return (
            <TabelaProdutividadeMobile
                producao={producao}
                equipes={equipes}
                onUpdateProducao={onUpdateProducao}
                onUpdateEquipe={onUpdateEquipe}
                readOnly={readOnly}
                totalM3Fixo={totalM3Fixo}
            />
        );
    }

    const handleChange = (horaIdx, equipeKey, value) => {
        if (readOnly) return;
        
        const numValue = value === '' ? null : Number(value);

        // Atualizar estado imediatamente (sem bloquear)
        const newProducao = producao.map((row, idx) => {
            if (idx === horaIdx) {
                const updatedRow = {
                    ...row,
                    [equipeKey]: numValue
                };
                
                let total = 0;
                EQUIPES.forEach(eq => {
                    const key = `equipe${eq}`;
                    const val = key === equipeKey ? numValue : updatedRow[key];
                    if (val && !isNaN(val)) total += val;
                });
                updatedRow.total = total;
                
                return updatedRow;
            }
            return row;
        });
        
        onUpdateProducao(newProducao);

        // Validar conflito com debounce (500ms após parar de digitar)
        if (conflictTimerRef.current) clearTimeout(conflictTimerRef.current);
        conflictTimerRef.current = setTimeout(() => {
            validarConflito(horaIdx, equipeKey, numValue);
        }, 500);
    };

    const calcularTotalEquipe = (equipeKey) => {
        return producao.reduce((acc, row) => {
            const val = row[equipeKey];
            return acc + (val && !isNaN(val) ? val : 0);
        }, 0);
    };

    const calcularTotalGeral = () => {
        return producao.reduce((acc, row) => acc + (row.total || 0), 0);
    };

    const getEquipeConfig = (numero) => {
        return equipes?.find(e => e.numero === numero) || { numero, dimensao: '', espessura_mm: 0, largura_mm: 0, comprimento_mm: 0 };
    };

    const calcularM3Equipe = (equipeNum) => {
        const config = getEquipeConfig(equipeNum);
        let totalM3 = 0;
        
        // Detectar segmentos de material baseado nas mudanças
        let materialAtual = config;
        let pecasSegmento = 0;
        
        producao.forEach((row, idx) => {
            const qtd = row[`equipe${equipeNum}`] || 0;
            
            // Verificar se há mudança de material nessa hora
            if (row.mudancasEquipes && row.mudancasEquipes[equipeNum]) {
                // Calcular o segmento anterior antes da mudança
                if (pecasSegmento > 0 && materialAtual.espessura_mm && materialAtual.largura_mm && materialAtual.comprimento_mm) {
                    const m3Segmento = pecasSegmento * (materialAtual.espessura_mm / 1000) * (materialAtual.largura_mm / 1000) * (materialAtual.comprimento_mm / 1000);
                    totalM3 += m3Segmento;
                }
                
                // Novo material a partir dessa hora
                const mudanca = row.mudancasEquipes[equipeNum];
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
        
        // Calcular segmento final
        if (pecasSegmento > 0 && materialAtual.espessura_mm && materialAtual.largura_mm && materialAtual.comprimento_mm) {
            const m3Segmento = pecasSegmento * (materialAtual.espessura_mm / 1000) * (materialAtual.largura_mm / 1000) * (materialAtual.comprimento_mm / 1000);
            totalM3 += m3Segmento;
        }
        
        return totalM3;
    };

    const calcularTotalM3 = () => {
        return EQUIPES.reduce((acc, eq) => acc + calcularM3Equipe(eq), 0);
    };

    const calcularM3Hora = (horaIdx) => {
        let totalM3 = 0;
        EQUIPES.forEach(eq => {
            const qtd = producao[horaIdx]?.[`equipe${eq}`] || 0;
            
            if (qtd) {
                // Determinar qual material estava sendo usado nessa hora
                let materialAtual = getEquipeConfig(eq);
                
                // Verificar se há mudança marcada nessa hora - se sim, usar o material da mudança
                if (producao[horaIdx].mudancasEquipes && producao[horaIdx].mudancasEquipes[eq]) {
                    const mudanca = producao[horaIdx].mudancasEquipes[eq];
                    materialAtual = {
                        espessura_mm: mudanca.espessura,
                        largura_mm: parseInt(mudanca.dimensao.split('x')[1]) || 0,
                        comprimento_mm: parseInt(mudanca.dimensao.split('x')[2]) || 0
                    };
                } else {
                    // Verificar se houve mudança em alguma hora anterior (usar o material mais recente)
                    for (let i = horaIdx - 1; i >= 0; i--) {
                        if (producao[i].mudancasEquipes && producao[i].mudancasEquipes[eq]) {
                            const mudanca = producao[i].mudancasEquipes[eq];
                            materialAtual = {
                                espessura_mm: mudanca.espessura,
                                largura_mm: parseInt(mudanca.dimensao.split('x')[1]) || 0,
                                comprimento_mm: parseInt(mudanca.dimensao.split('x')[2]) || 0
                            };
                            break;
                        }
                    }
                }
                
                if (materialAtual.espessura_mm && materialAtual.largura_mm && materialAtual.comprimento_mm) {
                    const m3 = qtd * (materialAtual.espessura_mm / 1000) * (materialAtual.largura_mm / 1000) * (materialAtual.comprimento_mm / 1000);
                    totalM3 += m3;
                }
            }
        });
        return totalM3;
    };



    const iniciarEdicao = (equipeNum) => {
        const config = getEquipeConfig(equipeNum);
        setDimensaoTemp({
            espessura: config.espessura_mm || '',
            largura: config.largura_mm || '',
            comprimento: config.comprimento_mm || '',
            camadas: config.camadas || ''
        });
        setEditandoEquipe(equipeNum);
    };

    const salvarDimensao = (equipeNum) => {
        const config = getEquipeConfig(equipeNum);
        const dimensaoStr = `${dimensaoTemp.espessura}x${dimensaoTemp.largura}x${dimensaoTemp.comprimento}`;
        onUpdateEquipe(equipeNum, {
            numero: equipeNum,
            dimensao: dimensaoStr,
            espessura_mm: Number(dimensaoTemp.espessura) || 0,
            largura_mm: Number(dimensaoTemp.largura) || 0,
            comprimento_mm: Number(dimensaoTemp.comprimento) || 0,
            camadas: Number(dimensaoTemp.camadas) || 0,
            qualidade: config.qualidade || '',
            contrato: config.contrato || ''
        });
        setEditandoEquipe(null);
    };

    const iniciarEdicaoProduto = (equipeNum) => {
        const config = getEquipeConfig(equipeNum);
        setProdutoTemp({
            qualidade: config.qualidade || '',
            contrato: config.contrato || ''
        });
        setEditandoProduto(equipeNum);
    };

    const salvarProduto = (equipeNum) => {
        const config = getEquipeConfig(equipeNum);
        onUpdateEquipe(equipeNum, {
            ...config,
            qualidade: produtoTemp.qualidade || '',
            contrato: produtoTemp.contrato || ''
        });
        setEditandoProduto(null);
    };

    const iniciarEdicaoInsumo = (equipeNum) => {
        const config = getEquipeConfig(equipeNum);
        const periodos = config.periodos_retalho && config.periodos_retalho.length > 0 
            ? [...config.periodos_retalho]
            : [{ inicio: '', fim: '' }];
        setInsumoTemp({ periodos });
        setEditandoInsumo(equipeNum);
    };

    const removerPeriodoRetalho = (idx) => {
        const novosPeriodos = insumoTemp.periodos.filter((_, i) => i !== idx);
        setInsumoTemp({
            periodos: novosPeriodos.length > 0 ? novosPeriodos : [{ inicio: '', fim: '' }]
        });
    };

    const atualizarPeriodoRetalho = (idx, campo, valor) => {
        const novosPeriodos = [...insumoTemp.periodos];
        novosPeriodos[idx] = {
            ...novosPeriodos[idx],
            [campo]: valor
        };
        
        // Se preencheu inicio e fim do último período, adiciona nova linha
        const isUltimoPeriodo = idx === novosPeriodos.length - 1;
        if (isUltimoPeriodo && novosPeriodos[idx].inicio && novosPeriodos[idx].fim) {
            novosPeriodos.push({ inicio: '', fim: '' });
        }
        
        setInsumoTemp({ periodos: novosPeriodos });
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

    const TABELA_VALORES = {
        '800': { rt: 15.1, capa: 22.1, total: 37.2 },
        '650': { rt: 14.1, capa: 21.1, total: 35.2 },
        '500': { rt: 13.1, capa: 19.1, total: 32.2 },
        '400': { rt: 12.1, capa: 18.1, total: 30.2 },
        '300': { rt: 11.1, capa: 17.1, total: 28.2 },
        '200': { rt: 10.1, capa: 15.1, total: 25.2 },
        '80': { rt: 9.1, capa: 10.1, total: 19.2 }
    };

    const calcularCapaRTDeM3 = (m3Equipe, equipeNum) => {
        const config = getEquipeConfig(equipeNum);
        
        const horasRT = calcularHorasRetalho(config.periodos_retalho);
        const horasCapa = 9 - horasRT;
        
        // Calcular para cada coluna
        const resultados = {};
        Object.keys(TABELA_VALORES).forEach(col => {
            const valores = TABELA_VALORES[col];
            
            // RT: horasRT * valorRT da coluna
            const rtCalc = horasRT * valores.rt;
            // Capa: horasCapa * valorCapa da coluna
            const capaCalc = horasCapa * valores.capa;
            // Somar os dois
            const totalCalc = rtCalc + capaCalc;
            // Dividir por 9 (horas trabalhadas seg-qui)
            const resultado = totalCalc / 9;
            
            resultados[col] = {
                resultado,
                valores
            };
        });
        
        // Encontrar coluna com valor mais próximo do M³ da equipe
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
        // Capa: M³ equipe - valorCalculado + valorFixoCapa
        const capaFinal = m3Equipe - res.resultado + res.valores.capa;
        // RT: Capa - 7
        const rtFinal = capaFinal - 7;
        
        return {
            capa: capaFinal,
            rt: rtFinal
        };
    };

    const calcularCapaRTPorEquipe = (equipeNum) => {
        const m3Equipe = totalM3Fixo ? (totalM3Fixo.porEquipe?.[equipeNum] || 0) : calcularM3Equipe(equipeNum);
        return calcularCapaRTDeM3(m3Equipe, equipeNum);
    };

    const calcularCapaRTTotal = () => {
        let totalCapa = 0;
        let totalRT = 0;
        
        EQUIPES.forEach(eq => {
            const resultado = calcularCapaRTPorEquipe(eq);
            totalCapa += resultado.capa;
            totalRT += resultado.rt;
        });
        
        return {
            capa: totalCapa,
            rt: totalRT
        };
    };

    // ===== Projeção até o fim do turno =====

    // Quantas horas da equipe têm lançamento preenchido na folha
    // (a média usa APENAS as horas já lançadas, não o relógio)
    const horasLancadasEquipe = (equipeNum) => {
        if (!dataFolha || HORAS.length === 0) return null;
        const agora = new Date();
        const hojeStr = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`;
        const isNoite = HORAS.includes('18:00') || HORAS.includes('23:00');

        let minutosAgora = agora.getHours() * 60 + agora.getMinutes();

        if (dataFolha !== hojeStr) {
            const diffDias = Math.round((new Date(hojeStr) - new Date(dataFolha)) / 86400000);
            // Turno da noite cruzando a meia-noite: folha do dia anterior ainda em andamento
            if (!(diffDias === 1 && isNoite && minutosAgora < 5 * 60)) {
                return null; // turno já encerrado ou data futura: sem projeção
            }
        }

        let lancadas = 0;
        producao.forEach(linha => {
            if (!HORAS_VALIDAS.includes(linha?.hora)) return;
            const v = linha?.[`equipe${equipeNum}`];
            if (v !== null && v !== undefined && v !== '' && !isNaN(Number(v))) lancadas++;
        });
        return Math.min(lancadas, HORAS_VALIDAS.length);
    };

    // Último material em uso pela equipe (considerando mudanças ao longo do dia)
    const getMaterialAtualEquipe = (equipeNum) => {
        for (let i = producao.length - 1; i >= 0; i--) {
            const m = producao[i]?.mudancasEquipes?.[equipeNum];
            if (m) {
                return {
                    espessura_mm: m.espessura,
                    largura_mm: parseInt(m.dimensao.split('x')[1]) || 0,
                    comprimento_mm: parseInt(m.dimensao.split('x')[2]) || 0
                };
            }
        }
        return getEquipeConfig(equipeNum);
    };

    // Projeção por equipe: ritmo médio das horas já lançadas aplicado até o fim do turno
    const calcularProjecaoEquipe = (equipeNum) => {
        const lancadas = horasLancadasEquipe(equipeNum);
        if (!lancadas) return null;
        const restantes = HORAS_VALIDAS.length - lancadas;
        if (restantes <= 0) return null;

        const pecasAtual = calcularTotalEquipe(`equipe${equipeNum}`);
        const m3Atual = totalM3Fixo ? (totalM3Fixo.porEquipe?.[equipeNum] || 0) : calcularM3Equipe(equipeNum);
        if (pecasAtual <= 0 && m3Atual <= 0) return null;

        const ritmo = pecasAtual / lancadas; // peças por hora (média só das horas lançadas)
        const materialAtual = getMaterialAtualEquipe(equipeNum);
        const m3PorPeca = (materialAtual.espessura_mm && materialAtual.largura_mm && materialAtual.comprimento_mm)
            ? (materialAtual.espessura_mm / 1000) * (materialAtual.largura_mm / 1000) * (materialAtual.comprimento_mm / 1000)
            : 0;

        const m3Proj = m3Atual + (ritmo * restantes * m3PorPeca);
        const capaRTProj = calcularCapaRTDeM3(m3Proj, equipeNum);

        return {
            pecas: pecasAtual + ritmo * restantes,
            m3: m3Proj,
            capa: capaRTProj.capa,
            rt: capaRTProj.rt,
            lancadas,
            restantes
        };
    };

    const calcularProjecaoTotal = () => {
        let totalM3 = 0;
        let totalRT = 0;
        EQUIPES.forEach(eq => {
            const p = calcularProjecaoEquipe(eq);
            if (p) {
                totalM3 += p.m3;
                totalRT += p.rt;
            }
        });
        return { m3: totalM3, rt: totalRT };
    };

    const salvarInsumo = (equipeNum) => {
        const config = getEquipeConfig(equipeNum);
        // Filtrar períodos vazios
        const periodosValidos = insumoTemp.periodos.filter(p => p.inicio && p.fim);
        onUpdateEquipe(equipeNum, {
            ...config,
            periodos_retalho: periodosValidos
        });
        setEditandoInsumo(null);
    };

    const marcarMudancaMaterial = (horaIdx) => {
        setEquipesComMudanca([]);
        setMarcandoMudanca(horaIdx);
    };

    const salvarMudancaMaterial = (horaIdx) => {
        if (equipesComMudanca.length === 0) {
            setMarcandoMudanca(null);
            return;
        }

        const newProducao = [...producao];
        const mudancas = {};

        equipesComMudanca.forEach(eq => {
            const config = getEquipeConfig(eq);
            if (config.dimensao) {
                // Descobrir material ANTERIOR (o que estava sendo usado antes dessa hora)
                let materialAnterior = null;
                for (let i = horaIdx - 1; i >= 0; i--) {
                    if (newProducao[i].mudancasEquipes && newProducao[i].mudancasEquipes[eq]) {
                        const m = newProducao[i].mudancasEquipes[eq];
                        materialAnterior = { espessura: m.espessura, dimensao: m.dimensao, qualidade: m.qualidade, contrato: m.contrato };
                        break;
                    }
                }
                mudancas[eq] = {
                    espessura: config.espessura_mm,
                    dimensao: config.dimensao,
                    qualidade: config.qualidade || '',
                    contrato: config.contrato || '',
                    // Salvar o material anterior para cálculo correto depois
                    materialAnterior: materialAnterior
                };
            }
        });

        newProducao[horaIdx] = {
            ...newProducao[horaIdx],
            mudancasEquipes: mudancas
        };

        onUpdateProducao(newProducao);
        setMarcandoMudanca(null);
        setEquipesComMudanca([]);
    };

    // Editar um material já marcado (linha 📐 MATERIAL) — corrige descrição sem desfazer mescla
    const abrirEdicaoMudanca = (horaIdx, eq) => {
        const mudanca = producao[horaIdx]?.mudancasEquipes?.[eq];
        if (!mudanca) return;
        const [esp, larg, comp] = (mudanca.dimensao || '').split('x');
        setMudancaTemp({ espessura: esp ?? '', largura: larg ?? '', comprimento: comp ?? '', qualidade: mudanca.qualidade || '', contrato: mudanca.contrato || '' });
        const ant = mudanca.materialAnterior;
        if (ant) {
            const [ae, al, ac] = (ant.dimensao || '').split('x');
            setAnteriorTemp({ espessura: ae ?? '', largura: al ?? '', comprimento: ac ?? '', qualidade: ant.qualidade || '', contrato: ant.contrato || '' });
        } else {
            setAnteriorTemp(null);
        }
        setEditandoMudanca({ horaIdx, eq });
    };

    const salvarEdicaoMudanca = () => {
        const { horaIdx, eq } = editandoMudanca;
        const mudancaAtual = producao[horaIdx]?.mudancasEquipes?.[eq];
        if (!mudancaAtual) return;
        const novaMudanca = {
            ...mudancaAtual,
            espessura: Number(mudancaTemp.espessura) || 0,
            dimensao: `${mudancaTemp.espessura || 0}x${mudancaTemp.largura || 0}x${mudancaTemp.comprimento || 0}`,
            qualidade: mudancaTemp.qualidade || '',
            contrato: mudancaTemp.contrato || ''
        };
        if (anteriorTemp) {
            novaMudanca.materialAnterior = {
                ...(mudancaAtual.materialAnterior || {}),
                espessura: Number(anteriorTemp.espessura) || 0,
                dimensao: `${anteriorTemp.espessura || 0}x${anteriorTemp.largura || 0}x${anteriorTemp.comprimento || 0}`,
                qualidade: anteriorTemp.qualidade || '',
                contrato: anteriorTemp.contrato || ''
            };
        }
        const newProducao = producao.map((row, idx) =>
            idx === horaIdx
                ? { ...row, mudancasEquipes: { ...row.mudancasEquipes, [eq]: novaMudanca } }
                : row
        );
        onUpdateProducao(newProducao);
        setEditandoMudanca(null);
        toast.success('Material atualizado!');
    };

    return (
        <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
                <thead>
                    <tr className="bg-blue-50">
                        <th className="border border-slate-300 px-2 py-1 text-left font-medium text-slate-600 text-xs">
                            DIMENS
                        </th>
                        <th className="border border-slate-300 px-2 py-1 text-left font-medium text-slate-600 text-xs">
                            INSUMO
                        </th>
                        {EQUIPES.map(eq => {
                            const config = getEquipeConfig(eq);
                            return (
                                <React.Fragment key={eq}>
                                    <th className="border border-slate-300 px-1 py-1 text-center min-w-[70px]">
                                        {readOnly ? (
                                            <div className="text-xs text-blue-700 font-normal">
                                                <div>{config.dimensao || '-'}</div>
                                                {(config.qualidade || config.contrato) && (
                                                    <div className="text-[10px] text-slate-600">
                                                        {[config.qualidade, config.contrato && `(${config.contrato})`].filter(Boolean).join(' ')}
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <Popover open={editandoEquipe === eq} onOpenChange={(open) => !open && setEditandoEquipe(null)}>
                                                <PopoverTrigger asChild>
                                                    <button
                                                        onClick={() => iniciarEdicao(eq)}
                                                        className="w-full text-xs text-blue-700 font-normal hover:bg-blue-100 rounded px-1 py-0.5 flex flex-col items-center justify-center"
                                                    >
                                                        <div className="flex flex-col items-center">
                                                            <div className="flex items-center gap-1">
                                                                {config.dimensao || <span className="text-slate-400">Definir</span>}
                                                                <Pencil className="w-3 h-3 text-slate-400" />
                                                            </div>
                                                            {(config.qualidade || config.contrato) && (
                                                                <div className="text-[10px] text-slate-600 font-normal">
                                                                    {[config.qualidade, config.contrato && `(${config.contrato})`].filter(Boolean).join(' ')}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </button>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-72 p-3">
                                                    <div className="space-y-2">
                                                        <p className="font-medium text-sm">Dimensão Equipe {eq}</p>
                                                        <p className="text-xs text-slate-500">Informe em milímetros (mm)</p>
                                                        <div className="grid grid-cols-3 gap-2">
                                                            <div>
                                                                <label className="text-xs text-slate-600">Espessura</label>
                                                                <Input
                                                                    type="number"
                                                                    value={dimensaoTemp.espessura}
                                                                    onChange={(e) => setDimensaoTemp({...dimensaoTemp, espessura: e.target.value})}
                                                                    placeholder="18"
                                                                    className="h-8 text-sm"
                                                                />
                                                            </div>
                                                            <div>
                                                                <label className="text-xs text-slate-600">Largura</label>
                                                                <Input
                                                                    type="number"
                                                                    value={dimensaoTemp.largura}
                                                                    onChange={(e) => setDimensaoTemp({...dimensaoTemp, largura: e.target.value})}
                                                                    placeholder="1220"
                                                                    className="h-8 text-sm"
                                                                />
                                                            </div>
                                                            <div>
                                                                <label className="text-xs text-slate-600">Comprimento</label>
                                                                <Input
                                                                    type="number"
                                                                    value={dimensaoTemp.comprimento}
                                                                    onChange={(e) => setDimensaoTemp({...dimensaoTemp, comprimento: e.target.value})}
                                                                    placeholder="2440"
                                                                    className="h-8 text-sm"
                                                                />
                                                            </div>
                                                        </div>
                                                        <div>
                                                            <label className="text-xs text-slate-600">Nº de Camadas</label>
                                                            <select
                                                                value={dimensaoTemp.camadas}
                                                                onChange={(e) => setDimensaoTemp({...dimensaoTemp, camadas: e.target.value})}
                                                                className="w-full h-8 text-sm border border-input rounded-md px-2 bg-transparent"
                                                            >
                                                                <option value="">Selecionar...</option>
                                                                <option value="3">3 camadas</option>
                                                                <option value="5">5 camadas</option>
                                                                <option value="7">7 camadas</option>
                                                                <option value="9">9 camadas</option>
                                                                <option value="11">11 camadas</option>
                                                                <option value="13">13 camadas</option>
                                                            </select>
                                                        </div>
                                                        <div className="flex justify-end gap-2 pt-2">
                                                            <Button size="sm" variant="outline" onClick={() => setEditandoEquipe(null)}>
                                                                <X className="w-3 h-3 mr-1" /> Cancelar
                                                            </Button>
                                                            <Button size="sm" onClick={() => salvarDimensao(eq)} className="bg-blue-600 hover:bg-blue-700">
                                                                <Check className="w-3 h-3 mr-1" /> Salvar
                                                            </Button>
                                                        </div>
                                                    </div>
                                                </PopoverContent>
                                            </Popover>
                                        )}
                                    </th>
                                    <th className="border border-slate-300 px-1 py-1 text-center min-w-[70px]">
                                        <Popover open={editandoInsumo === eq} onOpenChange={(open) => !open && setEditandoInsumo(null)}>
                                            <PopoverTrigger asChild>
                                                <button
                                                    onClick={() => iniciarEdicaoInsumo(eq)}
                                                    className="w-full text-xs text-purple-700 font-normal hover:bg-purple-100 rounded px-1 py-0.5 flex flex-col items-center justify-center"
                                                >
                                                    {config.periodos_retalho && config.periodos_retalho.length > 0 ? (
                                                        <div className="flex flex-col items-center gap-0.5">
                                                            <div className="text-[10px]">RT: {calcularHorasRetalho(config.periodos_retalho).toFixed(2)}h</div>
                                                            <div className="text-[10px]">Capa: {(9 - calcularHorasRetalho(config.periodos_retalho)).toFixed(2)}h</div>
                                                            <Pencil className="w-3 h-3 text-slate-400 mt-0.5" />
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center gap-1">
                                                            <span className="text-slate-400">Definir</span>
                                                            <Pencil className="w-3 h-3 text-slate-400" />
                                                        </div>
                                                    )}
                                                </button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-80 p-3">
                                                <div className="space-y-3">
                                                    <p className="font-medium text-sm">USO DE RETALHO - Equipe {eq}</p>
                                                    <div className="max-h-64 overflow-y-auto space-y-2">
                                                        {insumoTemp.periodos?.map((periodo, idx) => (
                                                            <div key={idx} className="grid grid-cols-2 gap-2 items-start">
                                                                <div>
                                                                    <label className="text-xs text-slate-600 font-medium">Inicio</label>
                                                                    <Input
                                                                        type="time"
                                                                        value={periodo.inicio}
                                                                        onChange={(e) => atualizarPeriodoRetalho(idx, 'inicio', e.target.value)}
                                                                        className="h-8 text-sm"
                                                                    />
                                                                </div>
                                                                <div>
                                                                    <label className="text-xs text-slate-600 font-medium">Fim</label>
                                                                    <div className="flex gap-1">
                                                                        <Input
                                                                            type="time"
                                                                            value={periodo.fim}
                                                                            onChange={(e) => atualizarPeriodoRetalho(idx, 'fim', e.target.value)}
                                                                            className="h-8 text-sm"
                                                                        />
                                                                        {insumoTemp.periodos.length > 1 && (
                                                                            <Button
                                                                                size="sm"
                                                                                variant="ghost"
                                                                                onClick={() => removerPeriodoRetalho(idx)}
                                                                                className="h-8 w-8 p-0 text-red-500 hover:text-red-700"
                                                                            >
                                                                                <X className="w-4 h-4" />
                                                                            </Button>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                    {insumoTemp.periodos && insumoTemp.periodos.some(p => p.inicio && p.fim) && (
                                                        <div className="bg-purple-50 border border-purple-200 rounded p-2">
                                                            <div className="text-xs text-purple-800">
                                                                <div className="font-medium">Total RT: {calcularHorasRetalho(insumoTemp.periodos).toFixed(2)}h</div>
                                                                <div className="mt-1 text-slate-600">
                                                                    Total Capa: {(9 - calcularHorasRetalho(insumoTemp.periodos)).toFixed(2)}h
                                                                    <span className="text-[10px] ml-1">(seg-qui)</span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    )}
                                                    <div className="flex justify-end gap-2 pt-2">
                                                        <Button size="sm" variant="outline" onClick={() => setEditandoInsumo(null)}>
                                                            <X className="w-3 h-3 mr-1" /> Cancelar
                                                        </Button>
                                                        <Button size="sm" onClick={() => salvarInsumo(eq)} className="bg-purple-600 hover:bg-purple-700">
                                                            <Check className="w-3 h-3 mr-1" /> Salvar
                                                        </Button>
                                                    </div>
                                                </div>
                                            </PopoverContent>
                                        </Popover>
                                    </th>
                                </React.Fragment>
                            );
                        })}
                        <th className="border border-slate-300 px-2 py-1 bg-slate-200"></th>
                    </tr>

                    <tr className="bg-amber-50">
                        <th className="border border-slate-300 px-2 py-1 text-left font-medium text-slate-600 text-xs" colSpan="2">
                            PRODUTO
                        </th>
                        {EQUIPES.map(eq => {
                            const config = getEquipeConfig(eq);
                            return (
                                <th key={eq} colSpan="2" className="border border-slate-300 px-1 py-1 text-center min-w-[105px]">
                                    {readOnly ? (
                                        <div className="text-[10px] text-slate-600">
                                            {config.qualidade && <div>{config.qualidade}</div>}
                                            {config.contrato && <div>{config.contrato}</div>}
                                            {!config.qualidade && !config.contrato && <span className="text-slate-400">-</span>}
                                        </div>
                                    ) : (
                                        <Popover open={editandoProduto === eq} onOpenChange={(open) => !open && setEditandoProduto(null)}>
                                            <PopoverTrigger asChild>
                                                <button
                                                    onClick={() => iniciarEdicaoProduto(eq)}
                                                    className="w-full text-[10px] text-slate-600 hover:bg-amber-100 rounded px-1 py-0.5"
                                                >
                                                    {config.qualidade || config.contrato ? (
                                                        <div className="flex flex-col items-center gap-0.5">
                                                            {config.qualidade && <div>{config.qualidade}</div>}
                                                            {config.contrato && <div>{config.contrato}</div>}
                                                            <Pencil className="w-3 h-3 text-slate-400" />
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center justify-center gap-1">
                                                            <span className="text-slate-400">Definir</span>
                                                            <Pencil className="w-3 h-3 text-slate-400" />
                                                        </div>
                                                    )}
                                                </button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-64 p-3">
                                                <div className="space-y-2">
                                                    <p className="font-medium text-sm">Produto Equipe {eq}</p>
                                                    <div className="space-y-2">
                                                        <div>
                                                            <label className="text-xs text-slate-600">Qualidade</label>
                                                            <Input
                                                                value={produtoTemp.qualidade}
                                                                onChange={(e) => setProdutoTemp({...produtoTemp, qualidade: e.target.value})}
                                                                placeholder="C+C, B+C..."
                                                                className="h-8 text-sm"
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="text-xs text-slate-600">Contrato</label>
                                                            <Input
                                                                value={produtoTemp.contrato}
                                                                onChange={(e) => setProdutoTemp({...produtoTemp, contrato: e.target.value})}
                                                                placeholder="Nº do contrato"
                                                                className="h-8 text-sm"
                                                            />
                                                        </div>
                                                    </div>
                                                    <div className="flex justify-end gap-2 pt-2">
                                                        <Button size="sm" variant="outline" onClick={() => setEditandoProduto(null)}>
                                                            <X className="w-3 h-3 mr-1" /> Cancelar
                                                        </Button>
                                                        <Button size="sm" onClick={() => salvarProduto(eq)} className="bg-blue-600 hover:bg-blue-700">
                                                            <Check className="w-3 h-3 mr-1" /> Salvar
                                                        </Button>
                                                    </div>
                                                </div>
                                            </PopoverContent>
                                        </Popover>
                                    )}
                                </th>
                            );
                        })}
                        <th className="border border-slate-300 px-2 py-1 bg-slate-200"></th>
                    </tr>
                    
                    <tr className="bg-slate-100">
                        <th className="border border-slate-300 px-2 py-2 text-left font-semibold text-slate-700 min-w-[60px]" colSpan="2">
                            HORA
                        </th>
                        {EQUIPES.map(eq => (
                            <th key={eq} colSpan="2" className="border border-slate-300 px-1 py-2 text-center font-semibold text-slate-700 min-w-[100px]">
                                <div className="text-xs text-slate-500">Equipe</div>
                                <div>{eq}</div>
                            </th>
                        ))}
                        <th className="border border-slate-300 px-2 py-2 text-center font-semibold text-slate-700 bg-slate-200 min-w-[100px]">
                            Total
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {HORAS.map((hora, horaIdx) => {
                            const mudancasEquipes = producao[horaIdx]?.mudancasEquipes;

                            return (
                                <React.Fragment key={hora}>
                                    {mudancasEquipes && Object.keys(mudancasEquipes).length > 0 && (
                                       <tr className="bg-gradient-to-r from-orange-100 to-amber-100">
                                           <td colSpan="2" className="border border-orange-300 px-2 py-2 font-bold text-orange-800 text-xs text-center">
                                               📐 MATERIAL
                                           </td>
                                           {EQUIPES.map(eq => {
                                               const mudanca = mudancasEquipes[eq];
                                               return (
                                                   <td key={eq} colSpan="2" className="border border-orange-300 px-1 py-2 text-center">
                                                        {mudanca ? (
                                                            <div className="text-xs">
                                                                {!readOnly ? (
                                                                    <Popover
                                                                        open={editandoMudanca?.horaIdx === horaIdx && editandoMudanca?.eq === eq}
                                                                        onOpenChange={(open) => !open && setEditandoMudanca(null)}
                                                                    >
                                                                        <PopoverTrigger asChild>
                                                                            <button
                                                                                onClick={() => abrirEdicaoMudanca(horaIdx, eq)}
                                                                                className="w-full rounded hover:bg-orange-100 transition-colors group"
                                                                                title="Clique para corrigir o material"
                                                                            >
                                                                                <div className="font-bold text-orange-800 flex items-center justify-center gap-1">
                                                                                    {mudanca.dimensao}
                                                                                    <Pencil className="w-2.5 h-2.5 opacity-0 group-hover:opacity-50" />
                                                                                </div>
                                                                                {(mudanca.contrato || mudanca.qualidade) && (
                                                                                    <div className="text-slate-700 text-[10px] mt-0.5">
                                                                                        {[mudanca.contrato, mudanca.qualidade].filter(Boolean).join(' ')}
                                                                                    </div>
                                                                                )}
                                                                            </button>
                                                                        </PopoverTrigger>
                                                                        <PopoverContent className="w-80 p-3" side="top">
                                                                            <div className="space-y-3">
                                                                                <p className="font-medium text-sm">Editar Material — Equipe {eq} às {hora}</p>
                                                                                <div className="grid grid-cols-3 gap-2">
                                                                                    <div>
                                                                                        <label className="text-xs text-slate-600">Espessura (mm)</label>
                                                                                        <Input type="number" value={mudancaTemp?.espessura ?? ''} onChange={(e) => setMudancaTemp({ ...mudancaTemp, espessura: e.target.value })} className="h-8 text-xs" />
                                                                                    </div>
                                                                                    <div>
                                                                                        <label className="text-xs text-slate-600">Largura (mm)</label>
                                                                                        <Input type="number" value={mudancaTemp?.largura ?? ''} onChange={(e) => setMudancaTemp({ ...mudancaTemp, largura: e.target.value })} className="h-8 text-xs" />
                                                                                    </div>
                                                                                    <div>
                                                                                        <label className="text-xs text-slate-600">Comprimento (mm)</label>
                                                                                        <Input type="number" value={mudancaTemp?.comprimento ?? ''} onChange={(e) => setMudancaTemp({ ...mudancaTemp, comprimento: e.target.value })} className="h-8 text-xs" />
                                                                                    </div>
                                                                                </div>
                                                                                <div className="grid grid-cols-2 gap-2">
                                                                                    <div>
                                                                                        <label className="text-xs text-slate-600">Contrato</label>
                                                                                        <Input value={mudancaTemp?.contrato ?? ''} onChange={(e) => setMudancaTemp({ ...mudancaTemp, contrato: e.target.value })} className="h-8 text-xs" />
                                                                                    </div>
                                                                                    <div>
                                                                                        <label className="text-xs text-slate-600">Qualidade</label>
                                                                                        <Input value={mudancaTemp?.qualidade ?? ''} onChange={(e) => setMudancaTemp({ ...mudancaTemp, qualidade: e.target.value })} className="h-8 text-xs" />
                                                                                    </div>
                                                                                </div>
                                                                                {anteriorTemp && (
                                                                                    <div className="border-t border-slate-200 pt-2">
                                                                                        <p className="text-xs font-semibold text-slate-600 mb-1.5">Material anterior (antes da mudança)</p>
                                                                                        <div className="grid grid-cols-3 gap-2">
                                                                                            <div>
                                                                                                <label className="text-[10px] text-slate-500">Espessura</label>
                                                                                                <Input type="number" value={anteriorTemp.espessura} onChange={(e) => setAnteriorTemp({ ...anteriorTemp, espessura: e.target.value })} className="h-8 text-xs" />
                                                                                            </div>
                                                                                            <div>
                                                                                                <label className="text-[10px] text-slate-500">Largura</label>
                                                                                                <Input type="number" value={anteriorTemp.largura} onChange={(e) => setAnteriorTemp({ ...anteriorTemp, largura: e.target.value })} className="h-8 text-xs" />
                                                                                            </div>
                                                                                            <div>
                                                                                                <label className="text-[10px] text-slate-500">Comprimento</label>
                                                                                                <Input type="number" value={anteriorTemp.comprimento} onChange={(e) => setAnteriorTemp({ ...anteriorTemp, comprimento: e.target.value })} className="h-8 text-xs" />
                                                                                            </div>
                                                                                        </div>
                                                                                    </div>
                                                                                )}
                                                                                <div className="flex justify-end gap-2">
                                                                                    <Button size="sm" variant="outline" onClick={() => setEditandoMudanca(null)}>
                                                                                        <X className="w-3 h-3 mr-1" /> Cancelar
                                                                                    </Button>
                                                                                    <Button size="sm" className="bg-orange-600 hover:bg-orange-700" onClick={salvarEdicaoMudanca}>
                                                                                        <Check className="w-3 h-3 mr-1" /> Salvar
                                                                                    </Button>
                                                                                </div>
                                                                            </div>
                                                                        </PopoverContent>
                                                                    </Popover>
                                                                ) : (
                                                                    <>
                                                                        <div className="font-bold text-orange-800">{mudanca.dimensao}</div>
                                                                        {(mudanca.contrato || mudanca.qualidade) && (
                                                                            <div className="text-slate-700 text-[10px] mt-0.5">
                                                                                {[mudanca.contrato, mudanca.qualidade].filter(Boolean).join(' ')}
                                                                            </div>
                                                                        )}
                                                                    </>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <span className="text-slate-400">-</span>
                                                        )}
                                                    </td>
                                                );
                                            })}
                                            <td className="border border-orange-300 px-2 py-2 bg-orange-200"></td>
                                        </tr>
                                    )}
                                <tr className="hover:bg-slate-50 transition-colors">
                                    <td colSpan="2" className="border border-slate-300 px-2 py-1 font-medium text-slate-700 bg-slate-50">
                                        <div className="flex items-center justify-between gap-2">
                                            <span>{hora}</span>
                                            {!readOnly && (
                                                <Popover open={marcandoMudanca === horaIdx} onOpenChange={(open) => !open && setMarcandoMudanca(null)}>
                                                    <PopoverTrigger asChild>
                                                        <button
                                                            onClick={() => marcarMudancaMaterial(horaIdx)}
                                                            className="text-orange-600 hover:text-orange-800 hover:bg-orange-50 rounded p-1"
                                                            title="Marcar mudança de material"
                                                        >
                                                            <Package className="w-3 h-3" />
                                                        </button>
                                                    </PopoverTrigger>
                                                    <PopoverContent className="w-80 p-3">
                                                        <div className="space-y-3">
                                                            <p className="font-medium text-sm">Mudança de Material às {hora}</p>
                                                            <p className="text-xs text-slate-500">Selecione as equipes que mudaram de material:</p>
                                                            <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                                                                {EQUIPES.map(eq => (
                                                                    <div key={eq} className="flex items-center gap-2">
                                                                        <Checkbox
                                                                            checked={equipesComMudanca.includes(eq)}
                                                                            onCheckedChange={(checked) => {
                                                                                if (checked) {
                                                                                    setEquipesComMudanca([...equipesComMudanca, eq]);
                                                                                } else {
                                                                                    setEquipesComMudanca(equipesComMudanca.filter(e => e !== eq));
                                                                                }
                                                                            }}
                                                                        />
                                                                        <label className="text-sm">Equipe {eq}</label>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                            <div className="flex justify-end gap-2 pt-2">
                                                                <Button size="sm" variant="outline" onClick={() => setMarcandoMudanca(null)}>
                                                                    <X className="w-3 h-3 mr-1" /> Cancelar
                                                                </Button>
                                                                <Button 
                                                                    size="sm" 
                                                                    onClick={() => salvarMudancaMaterial(horaIdx)} 
                                                                    className="bg-orange-600 hover:bg-orange-700"
                                                                    disabled={equipesComMudanca.length === 0}
                                                                >
                                                                    <Check className="w-3 h-3 mr-1" /> Salvar
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    </PopoverContent>
                                                </Popover>
                                            )}
                                        </div>
                                    </td>
                                    {EQUIPES.map(eq => {
                                       const equipeKey = `equipe${eq}`;
                                       const value = producao[horaIdx]?.[equipeKey];
                                       return (
                                           <td key={eq} colSpan="2" className="border border-slate-300 p-0">
                                                <Input
                                                    type="number"
                                                    value={value ?? ''}
                                                    onChange={(e) => handleChange(horaIdx, equipeKey, e.target.value)}
                                                    className="w-full h-9 text-center border-0 rounded-none focus:ring-2 focus:ring-blue-500 focus:z-10"
                                                    readOnly={readOnly}
                                                    min="0"
                                                />
                                            </td>
                                        );
                                    })}
                                    <td className="border border-slate-300 px-3 py-1 text-center font-semibold bg-slate-100 min-w-[100px]">
                                        <div className="text-slate-800">{producao[horaIdx]?.total || 0} pç</div>
                                        <div className="text-xs text-green-700 font-normal">
                                            {calcularM3Hora(horaIdx).toFixed(3)} m³
                                        </div>
                                    </td>
                                </tr>
                            </React.Fragment>
                        );
                    })}
                    
                    <tr className="bg-slate-200 font-bold">
                        <td colSpan="2" className="border border-slate-300 px-2 py-2 text-slate-800">TOTAL:</td>
                        {EQUIPES.map(eq => (
                            <td key={eq} colSpan="2" className="border border-slate-300 px-1 py-2 text-center text-slate-800">
                                {calcularTotalEquipe(`equipe${eq}`)}
                            </td>
                        ))}
                        <td className="border border-slate-300 px-2 py-2 text-center bg-blue-600 text-white">
                            {calcularTotalGeral()}
                        </td>
                    </tr>
                    
                    <tr className="bg-green-100 font-bold">
                        <td colSpan="2" className="border border-slate-300 px-2 py-2 text-green-800">TOTAL M³:</td>
                        {EQUIPES.map(eq => (
                            <td key={eq} colSpan="2" className="border border-slate-300 px-1 py-2 text-center text-green-800 text-xs">
                                {totalM3Fixo ? (totalM3Fixo.porEquipe?.[eq]?.toFixed(3) || '0.000') : calcularM3Equipe(eq).toFixed(3)}
                            </td>
                        ))}
                        <td className="border border-slate-300 px-2 py-2 text-center bg-green-600 text-white">
                            {totalM3Fixo ? (totalM3Fixo.total?.toFixed(3) || '0.000') : calcularTotalM3().toFixed(3)}
                        </td>
                    </tr>

                    <tr className="bg-blue-100 font-bold">
                        <td colSpan="2" className="border border-slate-300 px-2 py-2 text-blue-800">Capa:</td>
                        {EQUIPES.map(eq => {
                            const resultado = calcularCapaRTPorEquipe(eq);
                            return (
                                <td key={eq} colSpan="2" className="border border-slate-300 px-1 py-2 text-center text-blue-800 text-xs">
                                    {resultado.capa.toFixed(2)}
                                </td>
                            );
                        })}
                        <td className="border border-slate-300 px-2 py-2 text-center bg-blue-600 text-white">
                            {calcularCapaRTTotal().capa.toFixed(2)}
                        </td>
                    </tr>

                    <tr className="bg-purple-100 font-bold">
                        <td colSpan="2" className="border border-slate-300 px-2 py-2 text-purple-800">RT:</td>
                        {EQUIPES.map(eq => {
                            const resultado = calcularCapaRTPorEquipe(eq);
                            return (
                                <td key={eq} colSpan="2" className="border border-slate-300 px-1 py-2 text-center text-purple-800 text-xs">
                                    {resultado.rt.toFixed(2)}
                                </td>
                            );
                        })}
                        <td className="border border-slate-300 px-2 py-2 text-center bg-purple-600 text-white">
                            {calcularCapaRTTotal().rt.toFixed(2)}
                        </td>
                    </tr>

                    {(() => {
                        const projecoes = {};
                        let temProjecao = false;
                        let exemploProj = null;
                        EQUIPES.forEach(eq => {
                            const p = calcularProjecaoEquipe(eq);
                            projecoes[eq] = p;
                            if (p) {
                                temProjecao = true;
                                exemploProj = p;
                            }
                        });
                        if (!temProjecao) return null;

                        return (
                            <React.Fragment>
                                <tr className="bg-emerald-50 font-semibold text-xs text-emerald-900">
                                    <td colSpan="2" className="border border-slate-300 px-2 py-1">
                                        <div>PROJEÇÃO M³</div>
                                        <div className="font-normal text-[10px]">
                                            ritmo das horas lançadas até {HORAS[HORAS.length - 1]} ({exemploProj.lancadas}h lançadas, {exemploProj.restantes}h restantes)
                                        </div>
                                    </td>
                                    {EQUIPES.map(eq => (
                                        <td key={eq} colSpan="2" className="border border-slate-300 px-1 py-1 text-center text-emerald-800 text-xs">
                                            {projecoes[eq] ? projecoes[eq].m3.toFixed(2) : <span className="text-slate-400 font-normal">-</span>}
                                        </td>
                                    ))}
                                    <td className="border border-slate-300 px-2 py-1 text-center bg-emerald-600 text-white">
                                        {calcularProjecaoTotal().m3.toFixed(2)}
                                    </td>
                                </tr>
                                <tr className="bg-amber-50 font-semibold text-xs text-amber-900">
                                    <td colSpan="2" className="border border-slate-300 px-2 py-1">
                                        <div>PROJEÇÃO RT</div>
                                        <div className="font-normal text-[10px]">no mesmo ritmo</div>
                                    </td>
                                    {EQUIPES.map(eq => (
                                        <td key={eq} colSpan="2" className="border border-slate-300 px-1 py-1 text-center text-amber-800 text-xs">
                                            {projecoes[eq] ? projecoes[eq].rt.toFixed(2) : <span className="text-slate-400 font-normal">-</span>}
                                        </td>
                                    ))}
                                    <td className="border border-slate-300 px-2 py-1 text-center bg-amber-600 text-white">
                                        {calcularProjecaoTotal().rt.toFixed(2)}
                                    </td>
                                </tr>
                            </React.Fragment>
                        );
                    })()}
                </tbody>
            </table>
        </div>
    );
}