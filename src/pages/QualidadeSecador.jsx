import React, { useState, useEffect, useRef, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Plus, FileText, AlertCircle, CheckCircle2, Loader2, BarChart2, ChevronDown, X, Trash2 } from 'lucide-react';
import DashboardQualidadeSecador from '@/components/secador/DashboardQualidadeSecador.jsx';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import TabConferenciaLaminas from '@/components/laminacao/TabConferenciaLaminas';
import TabLarguraUmidade from '@/components/secador/TabLarguraUmidade';
import DropdownEditavel from '@/components/laminacao/DropdownEditavel';
import AssinaturaModal from '@/components/qualidade-acabamento/AssinaturaModal';
import AssinaturaFolha from '@/components/qualidade-acabamento/AssinaturaFolha';
import BotaoGerarPdf from '@/components/BotaoGerarPdf';
import CabecalhoPdfSecador from '@/components/secador/CabecalhoPdfSecador.jsx';

const SECADORES = ['INDUMEC', 'OMECO 01', 'OMECO 02', 'FEZER'];
const BACKUP_PREFIX = 'secador_qualidade_backup_';
const SECADOR_ATIVO_KEY = 'secador_qualidade_ativo';

// Salva cópia da folha no localStorage (backup de segurança)
function salvarBackup(folha) {
    if (!folha?.id) return;
    try {
        const key = BACKUP_PREFIX + folha.id;
        localStorage.setItem(key, JSON.stringify({
            ...folha,
            _backup_time: Date.now()
        }));
    } catch(e) { /* localStorage cheio — ignora */ }
}

// Recupera backup do localStorage
function carregarBackup(folhaId) {
    try {
        const key = BACKUP_PREFIX + folhaId;
        const raw = localStorage.getItem(key);
        if (!raw) return null;
        const data = JSON.parse(raw);
        const idade = Date.now() - (data._backup_time || 0);
        // Backup expira em 24 horas
        if (idade > 24 * 60 * 60 * 1000) {
            localStorage.removeItem(key);
            return null;
        }
        delete data._backup_time;
        return data;
    } catch(e) { return null; }
}

function limparBackup(folhaId) {
    try { localStorage.removeItem(BACKUP_PREFIX + folhaId); } catch(e) {}
}

// Retorna o timestamp do backup (para comparar com updated_date do DB)
function getBackupTime(folhaId) {
    try {
        const raw = localStorage.getItem(BACKUP_PREFIX + folhaId);
        if (!raw) return 0;
        const data = JSON.parse(raw);
        return data._backup_time || 0;
    } catch { return 0; }
}

// Horas do turno DIA: 07:00 até 16:00 (10 horas)
const HORAS_DIA = ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00'];
// Horas do turno NOITE: 17:00 até 06:00 (14 horas)
const HORAS_NOITE = ['17:00','18:00','19:00','20:00','21:00','22:00','23:00','00:00','01:00','02:00','03:00','04:00','05:00','06:00'];

function getHorasByTurno(turno) {
    return turno === 'noite' ? HORAS_NOITE : HORAS_DIA;
}

// Helper: retorna [dataBrasilia, horaBrasilia] usando Intl (sempre correto, independente do navegador)
function getBrasiliaInfo() {
    const agora = new Date();
    // 'sv-SE' locale → formato YYYY-MM-DD
    const data = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(agora);
    const horaStr = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hour12: false }).format(agora);
    const hora = parseInt(horaStr, 10);
    return { data, hora };
}

// Retorna a "data de produção" atual (horário de Brasília).
// Entre 00:00-06:59 → a data de produção é ontem (turno noite continua ativo)
// Entre 07:00-23:59 → data de produção é hoje
function getDataProducaoHoje() {
    const { data, hora } = getBrasiliaInfo();
    if (hora < 7) {
        // Madrugada: o turno noite do dia anterior ainda está ativo
        const [ano, mes, dia] = data.split('-').map(Number);
        const ontem = new Date(ano, mes - 1, dia - 1);
        return format(ontem, 'yyyy-MM-dd');
    }
    return data;
}

// Retorna as datas que devem ser consideradas "hoje" para busca de folhas ativas.
// Inclui a data de hoje E, se for madrugada (00:00-06:59), também a data de ontem
// (para capturar folhas do turno noite que cruzaram a meia-noite).
function getDatasAtivas() {
    const { data, hora } = getBrasiliaInfo();
    if (hora < 7) {
        const [ano, mes, dia] = data.split('-').map(Number);
        const ontem = new Date(ano, mes - 1, dia - 1);
        return [data, format(ontem, 'yyyy-MM-dd')];
    }
    return [data];
}

function criarRegistroVazio(hora) {
    return {
        hora,
        data_registro: format(new Date(), 'dd/MMM', { locale: ptBR }),
        esp_freq: 0, esp_minima: 0, esp_maxima: 0,
        comp: 0, comp2: 0,
        larg_freq: 0, larg_minima: 0, larg_maxima: 0,
        esquadro: 0, esquadro2: 0, temp_minima: 0, temp_maxima: 0,
        cab1_p1: 0, cab1_p2: 0, cab1_p3: 0, cab1_p4: 0, cab1_p5: 0, cab1_p6: 0,
        cab2_p1: 0, cab2_p2: 0, cab2_p3: 0, cab2_p4: 0, cab2_p5: 0, cab2_p6: 0,
        larg1_p1: 0, larg1_p2: 0, larg1_p3: 0, larg1_p4: 0,
        larg1_p5: 0, larg1_p6: 0, larg1_p7: 0, larg1_p8: 0,
        larg2_p1: 0, larg2_p2: 0, larg2_p3: 0, larg2_p4: 0,
        larg2_p5: 0, larg2_p6: 0, larg2_p7: 0, larg2_p8: 0,
        obs: '', obs2: '', obs3: '', obs4: '', obs5: '', responsavel: '', material: '',
        umidades: 0, umidade_real: 0, umidade_real_2: 0, umidade_predominante: 0,
        vel_calculada: 0, vel_final: 0, contagem_pacotes: 0, contagem_pacotes_2: 0,
        cliente: '', pedido: ''
    };
}

function criarLinhaLamina(hora, data_registro) {
    const obj = { responsavel: 'N/D', material: 'N/D', contrato: 'N/D', hora: hora || '', data_registro: data_registro || '' };
    for (let i = 1; i <= 20; i++) obj[`lamina_${String(i).padStart(2, '0')}`] = 0;
    // Campos independentes da aba Largura/Umidade
    for (let i = 1; i <= 10; i++) obj[`largura_${String(i).padStart(2, '0')}`] = 0;
    for (let i = 1; i <= 10; i++) obj[`umidade_${String(i).padStart(2, '0')}`] = 0;
    return obj;
}

function normalizarRegistro(reg) {
    // Garante que campos numéricos nunca fiquem null/undefined
    const numericos = ['esp_freq','esp_minima','esp_maxima','comp','comp2','larg_freq','larg_minima','larg_maxima',
        'esquadro','esquadro2','temp_minima','temp_maxima',
        'cab1_p1','cab1_p2','cab1_p3','cab1_p4','cab1_p5','cab1_p6',
        'cab2_p1','cab2_p2','cab2_p3','cab2_p4','cab2_p5','cab2_p6',
        'larg1_p1','larg1_p2','larg1_p3','larg1_p4','larg1_p5','larg1_p6','larg1_p7','larg1_p8',
        'larg2_p1','larg2_p2','larg2_p3','larg2_p4','larg2_p5','larg2_p6','larg2_p7','larg2_p8',
        'umidades','umidade_real','umidade_real_2','umidade_predominante','vel_calculada','vel_final','contagem_pacotes','contagem_pacotes_2'];
    const norm = { ...reg };
    numericos.forEach(k => { if (norm[k] == null) norm[k] = 0; });
    return norm;
}

function mergeRegistroComDB(localReg, dbReg) {
    if (!dbReg) return localReg;
    if (!localReg) return dbReg;
    const merged = { ...localReg };
    const numericos = ['esp_freq','esp_minima','esp_maxima','comp','comp2','larg_freq','larg_minima','larg_maxima',
        'esquadro','esquadro2','temp_minima','temp_maxima',
        'cab1_p1','cab1_p2','cab1_p3','cab1_p4','cab1_p5','cab1_p6',
        'cab2_p1','cab2_p2','cab2_p3','cab2_p4','cab2_p5','cab2_p6',
        'larg1_p1','larg1_p2','larg1_p3','larg1_p4','larg1_p5','larg1_p6','larg1_p7','larg1_p8',
        'larg2_p1','larg2_p2','larg2_p3','larg2_p4','larg2_p5','larg2_p6','larg2_p7','larg2_p8',
        'umidades','umidade_real','umidade_real_2','umidade_predominante','vel_calculada','vel_final','contagem_pacotes','contagem_pacotes_2'];
    // Estratégia: se o valor local for 0/vazio (usuário não tocou), preserva o valor do banco.
    // Isso protege contra perda de dados quando outro usuário/tab preencheu o mesmo campo.
    numericos.forEach(k => {
        const localVal = parseFloat(merged[k] ?? 0);
        const dbVal = parseFloat(dbReg[k] ?? 0);
        if (localVal === 0 && dbVal !== 0) merged[k] = dbVal;
    });
    const textos = ['obs','obs2','obs3','obs4','obs5','responsavel','material',
        'obs_status','obs_inicio','obs_fim','obs_status_2','obs_inicio_2','obs_fim_2',
        'obs_status_3','obs_inicio_3','obs_fim_3','obs_status_4','obs_inicio_4','obs_fim_4',
        'obs_status_5','obs_inicio_5','obs_fim_5','cliente','pedido'];
    textos.forEach(k => {
        if ((!merged[k] || merged[k] === '') && dbReg[k]) merged[k] = dbReg[k];
    });
    return merged;
}

function mergeConferenciaComDB(localConf, dbConf) {
    if (!dbConf || dbConf.length === 0) return localConf;
    if (!localConf || localConf.length === 0) return dbConf;
    const maxLen = Math.max(dbConf.length, localConf.length);
    const result = [];
    for (let i = 0; i < maxLen; i++) {
        const dbRow = dbConf[i] || {};
        const localRow = localConf[i] || {};
        const mergedRow = { ...dbRow };
        // Só sobrescreve o banco com valores locais NÃO-ZERADOS/NÃO-VAZIOS.
        // Zeros locais (campos nunca tocados) preservam o valor do banco — evita perda de dados.
        Object.keys(localRow).forEach(k => {
            const lv = localRow[k];
            if (typeof lv === 'number') {
                if (lv !== 0) mergedRow[k] = lv;
            } else if (typeof lv === 'string') {
                if (lv.trim() !== '') mergedRow[k] = lv;
            } else {
                mergedRow[k] = lv;
            }
        });
        result.push(mergedRow);
    }
    return result;
}

// Folhas com data a partir de 24/09/2026 usam as revisões novas de RQ; anteriores mantêm as antigas
const DATA_NOVOS_RQ = '2026-09-24';

function montarFolha(folhaDB, turno) {
    const horas = getHorasByTurno(turno || 'dia');
    const registros = horas.map(hora => {
        const existente = (folhaDB.registros || []).find(r => r.hora === hora);
        return existente ? normalizarRegistro(existente) : criarRegistroVazio(hora);
    });
    // Preserva registros com horas não-padrão (evita perda de dados inesperada)
    const extrasReg = (folhaDB.registros || []).filter(r => r.hora && !horas.includes(r.hora)).map(r => normalizarRegistro(r));
    const todosRegistros = [...registros, ...extrasReg];
    const dataFormatada = format(new Date(), 'dd/MMM', { locale: ptBR });
    const confExistente = folhaDB.conferencia_laminas || [];
    const conferencia = horas.map(h => {
        const existente = confExistente.find(r => r.hora === h);
        return existente || criarLinhaLamina(h, dataFormatada);
    });
    // Preserva linhas extras adicionadas pelo usuário (sem hora correspondente)
    const extras = confExistente.filter(r => !horas.includes(r.hora));
    return { ...folhaDB, registros: todosRegistros, conferencia_laminas: [...conferencia, ...extras] };
}

export default function QualidadeSecador() {
    const [folhas, setFolhas] = useState([]);         // todas as folhas
    const [secadorAtivo, setSecadorAtivo] = useState(() => {
        try { return localStorage.getItem(SECADOR_ATIVO_KEY) || 'INDUMEC'; }
        catch { return 'INDUMEC'; }
    });
    const [folhaAtual, setFolhaAtual] = useState(null);        // folha do secador ativo
    const [loading, setLoading] = useState(true);
    const [salvando, setSalvando] = useState(false);
    const [salvoOk, setSalvoOk] = useState(false);
    const [alteracoesPendentes, setAlteracoesPendentes] = useState(false);
    const [aba, setAba] = useState('principal');
    const [showDashboard, setShowDashboard] = useState(false);
    const [showNovaFolha, setShowNovaFolha] = useState(false);
    const [confirmarExclusao, setConfirmarExclusao] = useState(false);
    const [showAssinatura, setShowAssinatura] = useState(false);
    const [user, setUser] = useState(null);
    const saveTimeouts = useRef(new Map());
    // Ref para sempre ter acesso à folhaAtual mais recente dentro do debounce
    const folhaAtualRef = useRef(null);

    useEffect(() => {
        const u = localStorage.getItem('usuarioLogado');
        if (u) setUser(JSON.parse(u));
    }, []);

    // Persiste o secador ativo para recuperação após reload
    useEffect(() => {
        try { localStorage.setItem(SECADOR_ATIVO_KEY, secadorAtivo); } catch {}
    }, [secadorAtivo]);

    const carregarFolhas = useCallback(async () => {
        setLoading(true);
        try {
            // Busca 1000 registros para garantir que o arquivo morto tenha histórico completo
            const todas = await base44.entities.FolhaQualidadeSecador.list('-created_date', 1000);
            // Deduplicate by ID to prevent duplicates in Arquivo Morto
            const _seen = new Set();
            const unicas = todas.filter(f => { if (_seen.has(f.id)) return false; _seen.add(f.id); return true; });
            setFolhas(unicas);
        } catch (e) {
            console.error(e);
        }
        setLoading(false);
    }, []);

    useEffect(() => { carregarFolhas(); }, [carregarFolhas]);

    // Assinatura em tempo real — NÃO sobrescreve folhaAtual enquanto há edições pendentes
    useEffect(() => {
        const unsubscribe = base44.entities.FolhaQualidadeSecador.subscribe((event) => {
            if (event.type === 'update' && event.data) {
                // Se o update é da folha que o usuário está editando agora, ignora
                // (nosso próprio save vai atualizar via setFolhaAtual diretamente)
                const ehFolhaAtual = folhaAtualRef.current?.id === event.data.id;
                if (ehFolhaAtual) return;

                // Atualiza folhas sem afetar a folha que está sendo editada
                setFolhas(prev => {
                    const folhaEditando = folhaAtualRef.current;
                    return prev.map(f => {
                        if (f.id === event.data.id) {
                            // Se é a folha que está sendo editada, mantém a versão local
                            if (folhaEditando && folhaEditando.id === f.id) return folhaEditando;
                            return { ...f, ...event.data };
                        }
                        return f;
                    });
                });
            } else if (event.type === 'create' && event.data) {
                setFolhas(prev => {
                    if (prev.some(f => f.id === event.data.id)) return prev;
                    return [event.data, ...prev];
                });
            } else if (event.type === 'delete' && event.data?.id) {
                // Não remove a folha que está sendo editada
                const folhaEditando = folhaAtualRef.current;
                if (folhaEditando && folhaEditando.id === event.data.id) return;
                setFolhas(prev => prev.filter(f => f.id !== event.data.id));
            }
        });
        return unsubscribe;
    }, []);

    // Mantém a ref sempre sincronizada com o estado mais recente
    useEffect(() => {
        folhaAtualRef.current = folhaAtual;
    }, [folhaAtual]);

    // Salva alterações pendentes ao desmontar o componente (troca de página / fechamento)
    // FAZ MERGE com o banco — nunca sobrescreve dados de outros usuários
    useEffect(() => {
        return () => {
            saveTimeouts.current.forEach(t => clearTimeout(t));
            const folha = folhaAtualRef.current;
            if (folha?.id && folha.status === 'em_andamento') {
                (async () => {
                    try {
                        let registrosNorm = folha.registros.map(r => normalizarRegistro(r));
                        let conferenciaFinal = folha.conferencia_laminas;
                        // Re-busca do DB e faz merge — IGUAL ao salvarAuto
                        try {
                            const folhaDB = await base44.entities.FolhaQualidadeSecador.get(folha.id);
                            if (folhaDB?.registros) {
                                const horas = getHorasByTurno(folha.turno || 'dia');
                                registrosNorm = horas.map(hora => {
                                    const localReg = folha.registros.find(r => r.hora === hora) || criarRegistroVazio(hora);
                                    const dbReg = folhaDB.registros.find(r => r.hora === hora);
                                    return normalizarRegistro(mergeRegistroComDB(localReg, dbReg));
                                });
                                // Preserva registros com horas não-padrão — tanto do DB quanto do LOCAL (evita perda de dados)
                                const extrasDB = folhaDB.registros.filter(r => r.hora && !horas.includes(r.hora)).map(r => normalizarRegistro(r));
                                const extrasLocal = folha.registros.filter(r => r.hora && !horas.includes(r.hora)).map(r => normalizarRegistro(r));
                                const extrasMap = new Map();
                                extrasDB.forEach(r => extrasMap.set(r.hora, r));
                                extrasLocal.forEach(r => {
                                    const existing = extrasMap.get(r.hora);
                                    extrasMap.set(r.hora, existing ? mergeRegistroComDB(r, existing) : r);
                                });
                                registrosNorm = [...registrosNorm, ...Array.from(extrasMap.values())];
                            }
                            if (folhaDB?.conferencia_laminas) {
                                conferenciaFinal = mergeConferenciaComDB(folha.conferencia_laminas, folhaDB.conferencia_laminas);
                            }
                            } catch (e) {
                            console.error('Erro ao buscar folha do DB para merge (unmount):', e);
                        }
                        await base44.entities.FolhaQualidadeSecador.update(folha.id, {
                            nome_inspector: folha.nome_inspector,
                            cliente: folha.cliente,
                            registros: registrosNorm,
                            conferencia_laminas: conferenciaFinal,
                            status: folha.status,
                            materiais_clientes: folha.materiais_clientes,
                            obs_geral: folha.obs_geral,
                        });
                        limparBackup(folha.id);
                    } catch (e) {
                        console.error('Erro ao salvar no unmount:', e);
                    }
                })();
            }
        };
    }, []);

    // Sincroniza folhaAtual com folhas — reage tanto à troca de secador quanto ao carregamento/atualização de folhas
    useEffect(() => {
        const datasAtivas = getDatasAtivas();
        const folhaDoSecador = folhas.find(f => datasAtivas.includes(f.data) && f.secador === secadorAtivo && f.status === 'em_andamento');
        if (folhaDoSecador) {
            setFolhaAtual(prev => {
                // Se já está editando essa folha, NÃO substitui (preserva edições locais)
                if (prev && prev.id === folhaDoSecador.id) return prev;
                // Verifica se há backup local MAIS RECENTE que o DB (protege contra dados não salvos)
                const backup = carregarBackup(folhaDoSecador.id);
                const backupTime = getBackupTime(folhaDoSecador.id);
                const dbUpdated = folhaDoSecador.updated_date ? new Date(folhaDoSecador.updated_date).getTime() : 0;
                if (backup && backupTime > dbUpdated) {
                    console.log('📦 Restaurando backup local de', folhaDoSecador.secador, '— dados recuperados!');
                    setAlteracoesPendentes(true);
                    // Também atualiza folhas com a versão do backup
                    const folhaRestaurada = montarFolha(backup, backup.turno || 'dia');
                    setFolhas(prevFolhas => prevFolhas.map(f => f.id === folhaRestaurada.id ? folhaRestaurada : f));
                    return folhaRestaurada;
                }
                if (backup) limparBackup(folhaDoSecador.id); // backup stale — remove
                return montarFolha(folhaDoSecador, folhaDoSecador.turno || 'dia');
            });
        } else {
            setFolhaAtual(prev => {
                // Se não achou folha, mas já existe folhaAtual que casa com o secador ativo (ex: durante salvamento),
                // mantém a folha atual em vez de mostrar "Sem folha aberta"
                if (prev && prev.secador === secadorAtivo && prev.status === 'em_andamento') return prev;
                return null;
            });
        }
    }, [secadorAtivo, folhas]);

    // Refs de proteção contra duplicação de folhas (cliques rápidos / duplo clique)
    const criandoFolhaRef = useRef(false);
    const folhasRef = useRef([]);
    useEffect(() => { folhasRef.current = folhas; }, [folhas]);

    const criarNovaFolha = async (secador, turno) => {
        // Ignora cliques repetidos enquanto uma criação está em andamento
        if (criandoFolhaRef.current) return;

        // Se já existe folha em andamento para este secador hoje, apenas abre ela
        // (evita o bug de várias folhas iguais que ficavam "presas" na tela)
        const datasAtivas = getDatasAtivas();
        const jaExiste = folhasRef.current.find(f => datasAtivas.includes(f.data) && f.secador === secador && f.status === 'em_andamento');
        if (jaExiste) {
            setSecadorAtivo(secador);
            setShowNovaFolha(false);
            setAba('principal');
            return;
        }

        criandoFolhaRef.current = true;
        try {
            const hoje = getDataProducaoHoje();
            const horas = getHorasByTurno(turno);
            const dataFormatada = format(new Date(), 'dd/MMM', { locale: ptBR });
            const registros = horas.map(h => criarRegistroVazio(h));
            const conferencia = horas.map(h => criarLinhaLamina(h, dataFormatada));
            const nova = await base44.entities.FolhaQualidadeSecador.create({
                data: hoje,
                secador,
                turno,
                nome_inspector: '',
                status: 'em_andamento',
                registros,
                conferencia_laminas: conferencia
            });
            const novaCompleta = montarFolha({ ...nova, secador, turno }, turno);
            setFolhas(prev => [novaCompleta, ...prev]);
            setSecadorAtivo(secador);
            setShowNovaFolha(false);
            setAba('principal');
        } finally {
            criandoFolhaRef.current = false;
        }
    };

    const salvarAuto = useCallback((folhaParaSalvar) => {
        if (!folhaParaSalvar?.id) return;
        // Usa um timeout POR FOLHA — trocar de secador não cancela o save da folha anterior
        const existing = saveTimeouts.current.get(folhaParaSalvar.id);
        if (existing) clearTimeout(existing);

        saveTimeouts.current.set(folhaParaSalvar.id, setTimeout(async () => {
            // Usa a ref para pegar a versão mais atualizada caso o usuário tenha continuado digitando
            const folha = folhaAtualRef.current?.id === folhaParaSalvar.id
                ? folhaAtualRef.current
                : folhaParaSalvar;

            setSalvando(true);
            try {
                // Normaliza registros antes de salvar (null → 0)
                let registrosNorm = folha.registros.map(r => normalizarRegistro(r));
                let conferenciaFinal = folha.conferencia_laminas;
                // Re-busca do DB e faz merge — NUNCA sobrescreve dados de outros usuários
                try {
                    const folhaDB = await base44.entities.FolhaQualidadeSecador.get(folha.id);
                    if (folhaDB?.registros) {
                        const horas = getHorasByTurno(folha.turno || 'dia');
                        registrosNorm = horas.map(hora => {
                            const localReg = folha.registros.find(r => r.hora === hora) || criarRegistroVazio(hora);
                            const dbReg = folhaDB.registros.find(r => r.hora === hora);
                            return normalizarRegistro(mergeRegistroComDB(localReg, dbReg));
                        });
                        // Preserva registros com horas não-padrão — tanto do DB quanto do LOCAL (evita perda de dados)
                        const extrasDB = folhaDB.registros.filter(r => r.hora && !horas.includes(r.hora)).map(r => normalizarRegistro(r));
                        const extrasLocal = folha.registros.filter(r => r.hora && !horas.includes(r.hora)).map(r => normalizarRegistro(r));
                        const extrasMap = new Map();
                        extrasDB.forEach(r => extrasMap.set(r.hora, r));
                        extrasLocal.forEach(r => {
                            const existing = extrasMap.get(r.hora);
                            extrasMap.set(r.hora, existing ? mergeRegistroComDB(r, existing) : r);
                        });
                        registrosNorm = [...registrosNorm, ...Array.from(extrasMap.values())];
                    }
                    if (folhaDB?.conferencia_laminas) {
                        conferenciaFinal = mergeConferenciaComDB(folha.conferencia_laminas, folhaDB.conferencia_laminas);
                    }
                } catch (e) {
                    console.error('Erro ao buscar folha do DB para merge:', e);
                }
                await base44.entities.FolhaQualidadeSecador.update(folha.id, {
                    nome_inspector: folha.nome_inspector,
                    cliente: folha.cliente,
                    registros: registrosNorm,
                    conferencia_laminas: conferenciaFinal,
                    status: folha.status,
                    materiais_clientes: folha.materiais_clientes,
                    obs_geral: folha.obs_geral,
                });
                // Salvo com sucesso — limpa backup (dados já estão seguros no servidor)
                limparBackup(folha.id);
                setAlteracoesPendentes(false);
                setSalvoOk(true);
                setTimeout(() => setSalvoOk(false), 2000);
            } catch (e) {
                console.error('Erro ao salvar:', e);
                // Mantém backup e flag para retry futuro
            }
            setSalvando(false);
            saveTimeouts.current.delete(folhaParaSalvar.id);
        }, 1000));  // debounce 1000ms — evita rate limit ao digitar rápido
    }, []);

    const updateFolha = (changes) => {
        if (!folhaAtual) return;
        const isAdmin = user?.tipo === 'admin';
        if (!isAdmin && folhaAtual.status === 'finalizada') return;

        const nova = {
            ...folhaAtual,
            ...changes,
            registros: changes.registros || folhaAtual.registros,
            conferencia_laminas: changes.conferencia_laminas || folhaAtual.conferencia_laminas,
            materiais_clientes: changes.materiais_clientes || folhaAtual.materiais_clientes,
        };
        setFolhaAtual(nova);
        setFolhas(prev => prev.map(f => f.id === nova.id ? nova : f));
        setAlteracoesPendentes(true);
        // Backup imediato no localStorage — protege contra qualquer imprevisto
        salvarBackup(nova);
        salvarAuto(nova);
    };

    const updateRegistro = (horaIdx, campo, valor) => {
        if (!folhaAtual) {
            console.error('❌ Erro: folhaAtual é null!');
            return;
        }
        const isAdmin = user?.tipo === 'admin';
        if (!isAdmin && folhaAtual.status === 'finalizada') return;

        const novosRegistros = [...folhaAtual.registros];
        const registroOriginal = novosRegistros[horaIdx];
        const regAtualizado = { 
            ...registroOriginal,
            [campo]: valor
        };

        const largCampos = ['larg1_p1','larg1_p2','larg1_p3','larg1_p4','larg1_p5','larg1_p6','larg1_p7','larg1_p8',
                            'larg2_p1','larg2_p2','larg2_p3','larg2_p4','larg2_p5','larg2_p6','larg2_p7','larg2_p8'];
        if (largCampos.includes(campo)) {
            const vals = largCampos.map(k => parseFloat(regAtualizado[k] ?? 0)).filter(v => v > 0);
            if (vals.length > 0) {
                const contagem = {};
                vals.forEach(v => { contagem[v] = (contagem[v] || 0) + 1; });
                const freqVal = parseFloat(Object.entries(contagem).sort((a, b) => b[1] - a[1])[0][0]);
                regAtualizado.larg_freq = freqVal;
                regAtualizado.larg_minima = Math.min(...vals);
                regAtualizado.larg_maxima = Math.max(...vals);
            }
        }

        const cabCampos = ['cab1_p1','cab1_p2','cab1_p3','cab1_p4','cab1_p5','cab1_p6',
                           'cab2_p1','cab2_p2','cab2_p3','cab2_p4','cab2_p5','cab2_p6'];
        if (cabCampos.includes(campo)) {
            const vals = cabCampos.map(k => parseFloat(regAtualizado[k] ?? 0)).filter(v => v > 0);
            if (vals.length > 0) {
                const contagem = {};
                vals.forEach(v => { contagem[v] = (contagem[v] || 0) + 1; });
                const freqVal = parseFloat(Object.entries(contagem).sort((a, b) => b[1] - a[1])[0][0]);
                regAtualizado.esp_freq = freqVal;
                regAtualizado.esp_minima = Math.min(...vals);
                regAtualizado.esp_maxima = Math.max(...vals);
            }
        }

        novosRegistros[horaIdx] = regAtualizado;
        updateFolha({ registros: novosRegistros });
    };

    const updateConferencia = (idx, campo, valor) => {
        if (!folhaAtual) return;
        const isAdmin = user?.tipo === 'admin';
        if (!isAdmin && folhaAtual.status === 'finalizada') return;
        
        const novaConferencia = [...folhaAtual.conferencia_laminas];
        // Preserva TODOS os campos da linha original
        const linhaOriginal = novaConferencia[idx];
        const linhaAtualizada = { 
            ...linhaOriginal,  // Mantém TODOS os campos existentes
            [campo]: valor     // Atualiza apenas o campo modificado
        };
        novaConferencia[idx] = linhaAtualizada;

        const LAMINAS_KEYS = Array.from({ length: 20 }, (_, i) => `lamina_${String(i + 1).padStart(2, '0')}`);
        const laminaVals = LAMINAS_KEYS.map(k => parseFloat(linhaAtualizada[k] ?? 0)).filter(v => v > 0);

        let novosRegistros = [...folhaAtual.registros];
        if (idx < novosRegistros.length) {
            // Preserva TODOS os campos do registro original
            const regOriginal = novosRegistros[idx];
            const regAtual = { ...regOriginal };
            if (laminaVals.length > 0) {
                const contagem = {};
                laminaVals.forEach(v => { const k = v.toFixed(4); contagem[k] = (contagem[k] || 0) + 1; });
                const freqVal = parseFloat(Object.entries(contagem).sort((a, b) => b[1] - a[1])[0][0]);
                regAtual.esp_freq = freqVal;
                regAtual.esp_minima = Math.min(...laminaVals);
                regAtual.esp_maxima = Math.max(...laminaVals);
            }
            // NÃO zera esp_freq/esp_minima/esp_maxima quando não há lâminas — preserva dados da tabela principal
            novosRegistros[idx] = regAtual;
        }

        updateFolha({ conferencia_laminas: novaConferencia, registros: novosRegistros });
    };

    const adicionarLinhaConferencia = () => {
        if (!folhaAtual) return;
        updateFolha({ conferencia_laminas: [...folhaAtual.conferencia_laminas, criarLinhaLamina()] });
    };

    const excluirFolha = async () => {
        if (!folhaAtual?.id) return;
        await base44.entities.FolhaQualidadeSecador.delete(folhaAtual.id);
        limparBackup(folhaAtual.id);
        setFolhas(prev => prev.filter(f => f.id !== folhaAtual.id));
        setFolhaAtual(null);
        setConfirmarExclusao(false);
    };

    const finalizarComAssinatura = async (assinaturaDataUrl) => {
        if (!folhaAtual?.id) return;
        // Cancela autosave pendente para evitar reverter o status após finalização
        const existingTimeout = saveTimeouts.current.get(folhaAtual.id);
        if (existingTimeout) { clearTimeout(existingTimeout); saveTimeouts.current.delete(folhaAtual.id); }
        limparBackup(folhaAtual.id);
        // Faz upload da assinatura
        let assinatura_url = '';
        try {
            const file = await fetch(assinaturaDataUrl).then(r => r.blob());
            const fileObj = new File([file], 'assinatura_secador.png', { type: 'image/png' });
            const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file: fileObj });
            assinatura_url = file_uri;
        } catch (e) { console.error(e); }

        const atualizada = { ...folhaAtual, status: 'finalizada', assinatura_url, assinatura_registrada: !!assinatura_url };
        await base44.entities.FolhaQualidadeSecador.update(folhaAtual.id, { status: 'finalizada', assinatura_url, assinatura_registrada: !!assinatura_url });
        // Remove do estado local (some da tela principal)
        setFolhas(prev => prev.map(f => f.id === atualizada.id ? atualizada : f));
        setFolhaAtual(null);
        setShowAssinatura(false);
    };

    const isAdmin = user?.tipo === 'admin';
    const isEncarregadoQualidade = user?.tipo === 'encarregado_qualidade';
    const bloqueado = folhaAtual?.status === 'finalizada' && !isAdmin;
    const datasAtivas = getDatasAtivas();

    // Folhas de hoje abertas (em_andamento) — finalizadas somem da tela principal
    const folhasHoje = folhas.filter(f => datasAtivas.includes(f.data) && f.status === 'em_andamento');
    const secadoresComFolha = folhasHoje.map(f => f.secador);
    
    // Arquivo morto: TODAS as folhas (incluindo finalizadas de todos os dias) — deduplicado por ID
    const _seenArq = new Set();
    const folhasArquivo = folhas.filter(f => {
        if (f.status === 'finalizada' || !datasAtivas.includes(f.data)) {
            if (_seenArq.has(f.id)) return false;
            _seenArq.add(f.id);
            return true;
        }
        return false;
    });

    if (loading) return (
        <div className="flex items-center justify-center min-h-screen bg-background">
            <Loader2 className="w-10 h-10 text-slate-400 animate-spin" />
        </div>
    );

    return (
        <div className="min-h-screen bg-background" style={{ touchAction: 'pan-x pan-y', overscrollBehavior: 'auto', overflowY: 'auto' }}>
            {/* Header */}
            <div className="bg-card/90 backdrop-blur-sm border-b sticky top-0 z-20 print:hidden shadow-sm">
                <div className="px-4 py-3">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div className="flex items-center gap-3">
                            <div>
                                <h1 className="text-base font-bold text-foreground">Qualidade — Secador</h1>
                                <p className="text-xs text-muted-foreground">{format(new Date(), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                            {salvando && <Loader2 className="w-4 h-4 text-yellow-500 animate-spin" />}
                            {salvoOk && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                            {alteracoesPendentes && !salvando && !salvoOk && (
                                <span className="text-[10px] bg-red-100 border border-red-400 text-red-700 px-2 py-0.5 rounded-full font-semibold animate-pulse">
                                    💾 Salvando...
                                </span>
                            )}
                            {/* Botão + Nova Folha */}
                            <div className="relative">
                                <button
                                    onClick={() => setShowNovaFolha(v => !v)}
                                    style={{ minHeight: 'unset', minWidth: 'unset' }}
                                    className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold h-8"
                                >
                                    <Plus className="w-3 h-3" /> Nova Folha
                                    <ChevronDown className="w-3 h-3" />
                                </button>
                                {showNovaFolha && (
                                    <div className="absolute right-0 top-full mt-1 bg-white border border-slate-300 rounded-xl shadow-2xl z-50 min-w-[240px] overflow-hidden">
                                        <div className="px-3 py-2 border-b border-slate-200 flex items-center justify-between">
                                            <span className="text-xs text-slate-500 font-semibold">SELECIONE O SECADOR</span>
                                            <button onClick={() => setShowNovaFolha(false)} style={{ minHeight: 'unset', minWidth: 'unset' }} className="text-slate-400 hover:text-slate-600">
                                                <X className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                        {SECADORES.map(secador => {
                                            const jaExiste = secadoresComFolha.includes(secador);
                                            return (
                                                <div key={secador}>
                                                    {!jaExiste ? (
                                                        <div className="border-b border-slate-200 last:border-0">
                                                            <div className="px-3 py-1.5 text-xs text-slate-500 font-semibold">{secador}</div>
                                                            <div className="flex">
                                                                <button
                                                                    onClick={() => criarNovaFolha(secador, 'dia')}
                                                                    style={{ minHeight: 'unset', minWidth: 'unset' }}
                                                                    className="flex-1 px-3 py-2 text-sm text-left hover:bg-amber-50 text-amber-800 font-medium transition-colors"
                                                                >
                                                                    ☀️ Turno Dia <span className="text-[11px] text-slate-400 block">07:00–16:00</span>
                                                                </button>
                                                                <button
                                                                    onClick={() => criarNovaFolha(secador, 'noite')}
                                                                    style={{ minHeight: 'unset', minWidth: 'unset' }}
                                                                    className="flex-1 px-3 py-2 text-sm text-left hover:bg-slate-50 text-slate-700 font-medium transition-colors border-l border-slate-200"
                                                                >
                                                                    🌙 Turno Noite <span className="text-[11px] text-slate-400 block">17:00–06:00</span>
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="px-3 py-2 flex items-center justify-between border-b border-slate-200 last:border-0 opacity-50">
                                                            <span className="text-sm text-slate-400">{secador}</span>
                                                            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full border border-green-300">Já criado</span>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                            {folhaAtual && folhaAtual.status === 'em_andamento' && (
                                <button onClick={() => setShowAssinatura(true)} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-xs font-semibold h-8">
                                    ✓ Finalizar
                                </button>
                            )}
                            {folhaAtual && isAdmin && (
                                <button onClick={() => setConfirmarExclusao(true)} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-1.5 px-3 py-1.5 border border-red-300 text-red-700 hover:bg-red-50 rounded-lg text-xs font-semibold h-8">
                                    <Trash2 className="w-3 h-3" />
                                </button>
                            )}
                            {folhaAtual && (
                                <button onClick={() => setShowDashboard(true)} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold h-8">
                                    <BarChart2 className="w-3 h-3" /> Dashboard
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Seletor de Secadores */}
                    <div className="flex gap-1.5 mt-3 flex-wrap">
                        {SECADORES.map(secador => {
                            const temFolha = secadoresComFolha.includes(secador);
                            const folhaSecador = folhasHoje.find(f => f.secador === secador);
                            const isAtivo = secador === secadorAtivo;
                            return (
                                <button
                                    key={secador}
                                    onClick={() => { setSecadorAtivo(secador); setAba('principal'); }}
                                    style={{ minHeight: 'unset', minWidth: 'unset' }}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 border ${
                                        isAtivo
                                            ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                                            : temFolha
                                                ? 'bg-white text-green-700 border-green-300 hover:bg-green-50'
                                                : 'bg-white text-slate-400 border-slate-200 hover:bg-slate-50'
                                    }`}
                                >
                                    {secador}
                                    {temFolha && (
                                        <span className={`ml-1.5 text-[9px] ${folhaSecador?.turno === 'noite' ? 'text-slate-700' : 'text-amber-600'}`}>
                                            {folhaSecador?.turno === 'noite' ? '🌙' : '☀️'}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    {/* Abas */}
                    <div className="flex gap-2 mt-3">
                        <button onClick={() => setAba('principal')}
                            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                                aba === 'principal' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}>
                            Controle Principal
                        </button>
                        <button onClick={() => setAba('laminas')}
                            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                                aba === 'laminas' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}>
                            Conf. Lâminas (RQ-05)
                        </button>
                        <button onClick={() => setAba('largura_umidade')}
                            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                                aba === 'largura_umidade' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}>
                            Largura / Umidade
                        </button>
                        <button onClick={() => setAba('arquivo')}
                            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                                aba === 'arquivo' ? 'bg-amber-700 text-white' : 'bg-amber-50 border border-amber-300 text-amber-700 hover:bg-amber-100'
                            }`}>
                            <FileText className="w-3 h-3" /> Arquivo Morto
                        </button>
                    </div>
                </div>
            </div>

            {/* Dashboard Modal */}
            {showDashboard && (
                <DashboardQualidadeSecador folhas={folhas} folhaAtual={folhaAtual} onClose={() => setShowDashboard(false)} />
            )}

            {/* Modal de assinatura para finalizar */}
            {showAssinatura && (
                <AssinaturaModal
                    onConfirmar={finalizarComAssinatura}
                    onCancelar={() => setShowAssinatura(false)}
                />
            )}

            {/* Fechar dropdown ao clicar fora */}
            {showNovaFolha && (
                <div className="fixed inset-0 z-40" onClick={() => setShowNovaFolha(false)} />
            )}

            {/* Modal confirmar exclusão */}
            {confirmarExclusao && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-sm w-full mx-4 shadow-2xl">
                        <div className="flex items-center gap-3 mb-3">
                            <Trash2 className="w-6 h-6 text-red-500" />
                            <h3 className="text-lg font-bold text-slate-800">Excluir Folha?</h3>
                        </div>
                        <p className="text-slate-600 text-sm mb-1">
                            <span className="text-slate-800 font-semibold">{folhaAtual?.secador}</span> — {folhaAtual?.turno === 'noite' ? '🌙 Turno Noite' : '☀️ Turno Dia'}
                        </p>
                        <p className="text-slate-400 text-xs mb-5">Todos os dados desta folha serão excluídos permanentemente.</p>
                        <div className="flex gap-3">
                            <button onClick={() => setConfirmarExclusao(false)} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex-1 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-sm font-semibold text-slate-700">
                                Cancelar
                            </button>
                            <button onClick={excluirFolha} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2">
                                <Trash2 className="w-4 h-4" /> Excluir
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Conteúdo */}
            {!folhaAtual && aba !== 'arquivo' ? (
                <div className="bg-card border border-border rounded-lg p-10 text-center mx-4 mt-4">
                    <AlertCircle className="w-14 h-14 text-amber-400 mx-auto mb-4" />
                    <p className="text-slate-600 text-lg font-medium mb-2">{secadorAtivo} — Sem folha aberta hoje</p>
                    <p className="text-slate-400 text-sm mb-5">Crie uma nova folha para começar o controle de qualidade.</p>
                    <div className="flex gap-3 justify-center">
                        <button onClick={() => criarNovaFolha(secadorAtivo, 'dia')} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-600 rounded-xl text-sm font-bold text-white">
                            ☀️ Turno Dia (07:00–16:00)
                        </button>
                        <button onClick={() => criarNovaFolha(secadorAtivo, 'noite')} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-2 px-5 py-2.5 bg-slate-700 hover:bg-slate-800 rounded-xl text-sm font-bold text-white">
                            🌙 Turno Noite (17:00–06:00)
                        </button>
                    </div>
                </div>
            ) : aba === 'principal' && folhaAtual ? (
                <TabelaPrincipal folha={folhaAtual} onUpdateRegistro={updateRegistro} onUpdateFolha={updateFolha} bloqueado={bloqueado} />
            ) : aba === 'laminas' && folhaAtual ? (
                <TabConferenciaLaminas
                    linhas={folhaAtual.conferencia_laminas || []}
                    registros={folhaAtual.registros || []}
                    onUpdate={updateConferencia}
                    onAddLinha={adicionarLinhaConferencia}
                    bloqueado={bloqueado}
                />
            ) : aba === 'largura_umidade' && folhaAtual ? (
                <TabLarguraUmidade
                    linhas={folhaAtual.conferencia_laminas || []}
                    registros={folhaAtual.registros || []}
                    onUpdate={updateConferencia}
                    onAddLinha={adicionarLinhaConferencia}
                    bloqueado={bloqueado}
                />
            ) : aba === 'arquivo' ? (
                <ArquivoMortoSecador folhas={folhasArquivo} folhaAtualId={folhaAtual?.id} isAdmin={isAdmin} isEncarregadoQualidade={isEncarregadoQualidade} user={user} onExcluir={(id) => setFolhas(prev => prev.filter(f => f.id !== id))} />
            ) : null}
        </div>
    );
}

/* ====== TABELA PRINCIPAL ====== */

// Campos de ESPESSURA comparados com o alvo da descrição do material
const CAMPOS_ESPESSURA = new Set(['esp_freq', 'esp_minima', 'esp_maxima']);

// Colunas da aba Largura/Umidade usadas como base para VARIAÇÃO/LARGURA e UMIDADE REAL/PREDOMINANTE
const LARGURA_CONF_KEYS = Array.from({ length: 10 }, (_, i) => `largura_${String(i + 1).padStart(2, '0')}`);
const UMIDADE_CONF_KEYS = Array.from({ length: 10 }, (_, i) => `umidade_${String(i + 1).padStart(2, '0')}`);

function moda(vals) {
    const contagem = {};
    vals.forEach(v => { const key = v.toFixed(2); contagem[key] = (contagem[key] || 0) + 1; });
    return parseFloat(Object.entries(contagem).sort((a, b) => b[1] - a[1])[0][0]);
}

// Calcula derivados a partir das colunas largura_01..10 e umidade_01..10 da aba Largura/Umidade
function calcularDerivados(confRow) {
    const result = { larg_freq: 0, larg_minima: 0, larg_maxima: 0, umidade_real: 0, umidade_real_2: 0, umidade_predominante: 0 };
    const largVals = LARGURA_CONF_KEYS.map(k => parseFloat(confRow?.[k] ?? 0)).filter(v => v > 0);
    if (largVals.length > 0) {
        result.larg_freq = moda(largVals);
        result.larg_minima = Math.min(...largVals);
        result.larg_maxima = Math.max(...largVals);
    }
    const umidVals = UMIDADE_CONF_KEYS.map(k => parseFloat(confRow?.[k] ?? 0)).filter(v => v > 0);
    if (umidVals.length > 0) {
        result.umidade_real = Math.min(...umidVals);
        result.umidade_real_2 = Math.max(...umidVals);
        result.umidade_predominante = moda(umidVals);
    }
    return result;
}

// Extrai a espessura-alvo (mm) de um texto de material.
// Aceita "3,1mm COMPENSADO" e o formato "LARG x COMP x ESP" (ex.: 1,28x1,26x3,1).
function extrairEspessuraAlvoTexto(txt) {
    if (!txt) return null;
    let m = String(txt).match(/(\d+(?:[.,]\d+)?)\s*mm/i);
    if (m) {
        const v = parseFloat(m[1].replace(',', '.'));
        if (!isNaN(v) && v > 0) return v;
    }
    const partes = String(txt).split(/\s*x\s*/i);
    if (partes.length >= 3) {
        const v = parseFloat(partes[2].replace(',', '.').trim());
        if (!isNaN(v) && v > 0) return v;
    }
    return null;
}

// Extrai a espessura-alvo (mm) da descrição do material. Ex.: "3,1mm COMPENSADO" -> 3.1
function extrairEspessuraAlvo(materiais_clientes) {
    if (!Array.isArray(materiais_clientes)) return null;
    for (const mc of materiais_clientes) {
        const v = extrairEspessuraAlvoTexto(mc?.material);
        if (v) return v;
    }
    return null;
}

// Verde (no alvo), amarelo (desvio de 0,1mm), vermelho (desvio de 0,2mm ou mais)
function corEspessuraVsAlvo(valor, alvo) {
    if (!alvo || !valor || valor <= 0) return '';
    const diff = Math.abs(valor - alvo);
    if (diff < 0.05) return 'bg-green-300';
    if (diff < 0.15) return 'bg-yellow-200';
    return 'bg-red-300';
}

function TabelaPrincipal({ folha, onUpdateRegistro, onUpdateFolha, bloqueado, celulasEditadas = [], editadoPor = '' }) {
    const modoTablet = localStorage.getItem('modoTablet') === 'true';
    const espessuraAlvo = extrairEspessuraAlvo(folha.materiais_clientes);

    return (
        <div className={modoTablet ? 'px-1 py-2' : 'px-4 py-4'} style={{ touchAction: 'pan-x pan-y' }}>
            {/* Cabeçalho do documento */}
            <div className={`flex items-start justify-between mb-4 border border-slate-300 rounded-lg p-3 bg-white ${modoTablet ? 'mx-1' : ''}`}>
                <div className="flex items-center gap-3">
                    <img src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d5bf03adf_image.png"
                        alt="Brasnile" className="h-12 w-auto object-contain" />
                    <div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <h2 className="text-lg font-bold text-slate-900 uppercase tracking-wide">
                                {(folha.data || '') >= DATA_NOVOS_RQ ? 'CONTROLE DE QUALIDADE SECADOR' : `RELATÓRIO ${folha.secador}`}
                            </h2>
                            {(folha.data || '') >= DATA_NOVOS_RQ && (
                                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-300">
                                    {folha.secador}
                                </span>
                            )}
                            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${folha.turno === 'noite' ? 'bg-slate-700 text-white' : 'bg-amber-400 text-amber-900'}`}>
                                {folha.turno === 'noite' ? '🌙 Noite' : '☀️ Dia'}
                            </span>
                            {folha.editado_por && (
                                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-yellow-200 text-yellow-800 border border-yellow-400">
                                    ✏️ Editado por: {folha.editado_por}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
                <div className="text-right text-xs text-slate-600 border border-slate-300 rounded p-2 bg-slate-50">
                    <div className="font-bold text-sm text-slate-900">RQ-05</div>
                    <div>{(folha.data || '') >= DATA_NOVOS_RQ ? 'Revisão: 07' : 'Revisão: 06'}</div>
                    <div>{(folha.data || '') >= DATA_NOVOS_RQ ? 'Data: 24/09/2026' : 'Data: 14/08/2024'}</div>
                    <div>Aprovado: Tayrine</div>
                </div>
            </div>

            {/* Data e Responsável */}
            <div className={`flex items-center gap-6 mb-4 p-2 border border-slate-200 rounded-lg bg-slate-50/50 ${modoTablet ? 'mx-1' : ''}`}>
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-700">Data:</span>
                    <span className="text-sm text-slate-800 font-semibold">{format(new Date(folha.data + 'T12:00'), 'dd/MM/yyyy')}</span>
                </div>
                <div className="flex items-center gap-2 flex-1">
                    <span className="text-sm font-medium text-slate-700">Responsável:</span>
                    <input
                        className="h-7 text-sm border border-slate-200 rounded px-2 py-0 focus:outline-none focus:ring-1 focus:ring-blue-400 max-w-xs"
                        value={folha.nome_inspector || ''}
                        onChange={e => onUpdateFolha({ nome_inspector: e.target.value })}
                        disabled={bloqueado}
                        placeholder="Nome do responsável"
                    />
                </div>
                <div className="flex items-center gap-2">
                    {[0, 1, 2].map(i => {
                        const mc = (folha.materiais_clientes || [])[i] || { material: '', cliente: '' };
                        return (
                            <div key={i} className="flex items-center gap-1.5 text-xs">
                                <input
                                    className="w-24 h-6 border border-slate-200 rounded px-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-400"
                                    value={mc.material}
                                    onChange={e => {
                                        const arr = [...(folha.materiais_clientes || [{},{},{}])];
                                        while (arr.length <= i) arr.push({});
                                        arr[i] = { ...arr[i], material: e.target.value };
                                        onUpdateFolha({ materiais_clientes: arr });
                                    }}
                                    disabled={bloqueado}
                                    placeholder={`Material ${i+1}`}
                                />
                                <input
                                    className="w-20 h-6 border border-slate-200 rounded px-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-400"
                                    value={mc.cliente}
                                    onChange={e => {
                                        const arr = [...(folha.materiais_clientes || [{},{},{}])];
                                        while (arr.length <= i) arr.push({});
                                        arr[i] = { ...arr[i], cliente: e.target.value };
                                        onUpdateFolha({ materiais_clientes: arr });
                                    }}
                                    disabled={bloqueado}
                                    placeholder={`Cliente ${i+1}`}
                                />
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Tabela de registros por hora */}
            <div className={`bg-white ${modoTablet ? 'overflow-x-auto' : 'border border-slate-300 rounded-lg'}`} style={modoTablet ? {} : { overflow: 'auto', maxHeight: 'calc(100vh - 350px)' }}>
                <table className="text-xs border-collapse" style={{ minWidth: '1550px', tableLayout: 'auto' }}>
                        <colgroup>
                            <col style={{ width: '50px' }} />
                            <col style={{ width: '55px' }} />
                            <col style={{ width: '60px' }} /><col style={{ width: '60px' }} /><col style={{ width: '60px' }} />
                            <col style={{ width: '60px' }} /><col style={{ width: '60px' }} />
                            <col style={{ width: '60px' }} /><col style={{ width: '60px' }} /><col style={{ width: '60px' }} />
                            <col style={{ width: '60px' }} /><col style={{ width: '60px' }} />
                            <col style={{ width: '70px' }} />
                            <col style={{ width: '70px' }} /><col style={{ width: '70px' }} />
                            <col style={{ width: '85px' }} />
                            <col style={{ width: '70px' }} />
                            <col style={{ width: '70px' }} />
                            <col style={{ width: '75px' }} /><col style={{ width: '75px' }} />
                            <col style={{ width: '120px' }} />
                            <col style={{ width: '180px' }} />
                            <col style={{ width: '100px' }} />
                            <col style={{ width: '100px' }} />
                        </colgroup>
                        <thead style={{ position: 'sticky', top: 0, zIndex: 30 }}>
                            <tr className="bg-slate-100">
                                <th rowSpan={2} className="px-1 py-2 text-center text-black border border-black whitespace-nowrap sticky left-0 z-20 bg-slate-100 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)] font-bold">HORA</th>
                                <th rowSpan={2} className="px-1 py-2 text-center text-black border border-black whitespace-nowrap sticky left-[50px] z-20 bg-slate-100 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)] font-bold">DATA</th>
                                <th colSpan={3} className="px-2 py-1 text-center bg-slate-100 border border-black text-black font-bold whitespace-nowrap">ESPESSURA</th>
                                <th rowSpan={2} colSpan={2} className="px-1 py-2 text-center bg-slate-100 border border-black text-black font-bold whitespace-nowrap text-[10px]">VARIAÇÃO COMPRIMENTO</th>
                                <th colSpan={3} className="px-2 py-1 text-center bg-slate-100 border border-black text-black font-bold whitespace-nowrap">VARIAÇÃO/LARGURA</th>
                                <th rowSpan={2} colSpan={2} className="px-1 py-2 text-center bg-slate-100 border border-black text-black font-bold whitespace-nowrap text-[10px]">VARIAÇÃO ESQUADRO</th>
                                <th rowSpan={2} className="px-1 py-2 text-center text-black border border-black font-bold whitespace-nowrap text-[10px]">UMIDADES</th>
                                <th colSpan={2} className="px-1 py-2 text-center text-black border border-black font-bold whitespace-nowrap text-[10px]" style={{ backgroundColor: '#D9E2F3' }}>UMIDADE REAL</th>
                                <th rowSpan={2} className="px-1 py-2 text-center text-black border border-black font-bold whitespace-nowrap text-[10px]" style={{ backgroundColor: '#D9E2F3' }}>UMIDADE PREDOMINANTE</th>
                                <th rowSpan={2} className="px-1 py-2 text-center text-black border border-black font-bold whitespace-nowrap text-[10px]">VEL CALCULADA</th>
                                <th rowSpan={2} className="px-1 py-2 text-center text-black border border-black font-bold whitespace-nowrap text-[10px]">VEL FINAL</th>
                                <th rowSpan={2} colSpan={2} className="px-1 py-2 text-center text-black border border-black font-bold whitespace-nowrap text-[10px]">CONTAGEM DOS PACOTES</th>
                                <th rowSpan={2} className="px-1 py-2 text-center text-black border border-black font-bold whitespace-nowrap">MATERIAL</th>
                                <th rowSpan={2} className="px-1 py-2 text-center text-black border border-black font-bold whitespace-nowrap">OBSERVAÇÃO</th>
                                <th rowSpan={2} className="px-1 py-2 text-center text-black border border-black font-bold whitespace-nowrap">CLIENTE</th>
                                <th rowSpan={2} className="px-1 py-2 text-center text-black border border-black font-bold whitespace-nowrap">PEDIDO</th>
                            </tr>
                            <tr className="bg-slate-100 text-[10px]">
                                <th className="px-1 py-1 border border-black text-black">Maior freq.</th>
                                <th className="px-1 py-1 border border-black text-black">Mín.</th>
                                <th className="px-1 py-1 border border-black text-black">Máx.</th>
                                <th className="px-1 py-1 border border-black text-black">Maior Frequência</th>
                                <th className="px-1 py-1 border border-black text-black">Mín.</th>
                                <th className="px-1 py-1 border border-black text-black">Máx.</th>
                                <th className="px-1 py-1 border border-black text-black" style={{ backgroundColor: '#D9E2F3' }}>Mín.</th>
                                <th className="px-1 py-1 border border-black text-black" style={{ backgroundColor: '#D9E2F3' }}>Máx.</th>
                            </tr>
                        </thead>
                        <tbody>
                            {folha.registros.map((reg, idx) => {
                                const confRow = (folha.conferencia_laminas || [])[idx] || {};
                                const deriv = calcularDerivados(confRow);
                                return (
                                    <LinhaRegistro key={reg.hora} reg={reg} idx={idx} deriv={deriv} onUpdate={onUpdateRegistro} bloqueado={bloqueado} celulasEditadas={celulasEditadas} editadoPor={editadoPor} espessuraAlvo={espessuraAlvo} />
                                );
                            })}
                        </tbody>
                    </table>
            </div>

            {/* Assinatura */}
            <div className="mt-6 text-center">
                {folha.assinatura_registrada ? (
                    <div className="inline-block">
                        <AssinaturaFolha entidade="secador" registroId={folha.id} />
                        <div className="border-t-2 border-slate-400 pt-1 mt-1">
                            <p className="text-xs text-slate-500">Assinatura responsável do setor</p>
                        </div>
                    </div>
                ) : (
                    <div className="inline-block border-t-2 border-slate-400 pt-1 px-16">
                        <p className="text-xs text-slate-500">Assinatura responsável do setor</p>
                    </div>
                )}
            </div>
        </div>
    );
}

const HORARIOS_OBS = (() => {
    const h = [];
    for (let hora = 7; hora <= 23; hora++) {
        h.push(`${String(hora).padStart(2,'0')}:00`);
        h.push(`${String(hora).padStart(2,'0')}:30`);
    }
    for (let hora = 0; hora <= 6; hora++) {
        h.push(`${String(hora).padStart(2,'0')}:00`);
        h.push(`${String(hora).padStart(2,'0')}:30`);
    }
    return h;
})();

function LinhaRegistro({ reg, idx, deriv = {}, onUpdate, bloqueado, celulasEditadas = [], editadoPor = '', espessuraAlvo = null }) {
    const campos = [
        'esp_freq', 'esp_minima', 'esp_maxima',
        'comp', 'comp2',
        'larg_freq', 'larg_minima', 'larg_maxima',
        'esquadro', 'esquadro2',
        'umidades', 'umidade_real', 'umidade_real_2', 'umidade_predominante',
        'vel_calculada', 'vel_final',
        'contagem_pacotes', 'contagem_pacotes_2',
    ];
    const camposReadOnly = new Set(['esp_freq', 'esp_minima', 'esp_maxima']);
    const camposAzul = new Set(['umidade_real', 'umidade_real_2', 'umidade_predominante']);
    // Alvo da linha: lê do material preenchido na própria linha; se vazio, usa o do cabeçalho.
    const alvoLinha = extrairEspessuraAlvoTexto(reg.material) || espessuraAlvo;

    return (
        <tr className="bg-white hover:bg-slate-50 transition-colors">
            <td className="px-2 py-1 text-center font-mono text-black border border-black whitespace-nowrap font-semibold sticky left-0 z-10 bg-white shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">{reg.hora}</td>
            <td className="px-2 py-1 text-center text-black border border-black whitespace-nowrap text-[10px] sticky left-[50px] z-10 bg-white shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)]">{reg.data_registro}</td>
            {campos.map(campo => {
                const chave = `${idx}:${campo}`;
                const editado = celulasEditadas.includes(chave);
                const corEditado = editado ? corPorUsuario(editadoPor) : '';
                const corEsp = CAMPOS_ESPESSURA.has(campo) ? corEspessuraVsAlvo(reg[campo], alvoLinha) : '';
                const bgBase = camposAzul.has(campo) ? 'bg-[#D9E2F3]' : (corEsp || 'bg-white');
                // Auto-preenchido da aba Largura/Umidade quando há dados (deriv > 0); senão, editável com o valor salvo.
                const derivVal = deriv[campo];
                const isAuto = derivVal !== undefined && derivVal > 0;
                const isReadOnly = camposReadOnly.has(campo) || isAuto;
                return (
                    <td key={campo} className={`border border-black p-0 ${bgBase} ${corEditado}`}>
                        {isReadOnly ? (
                            <span className="block text-center text-black font-bold text-xs px-1 py-1">
                                {isAuto ? Number(derivVal) : (reg[campo] > 0 ? Number(reg[campo]).toFixed(2) : '—')}
                            </span>
                        ) : (
                            <NumInput
                                value={reg[campo]}
                                onChange={v => onUpdate(idx, campo, v)}
                                disabled={bloqueado}
                            />
                        )}
                    </td>
                );
            })}
            {/* MATERIAL */}
            <td className="border border-black p-0">
                <input
                    type="text"
                    value={reg.material || ''}
                    onChange={e => onUpdate(idx, 'material', e.target.value)}
                    disabled={bloqueado}
                    className="w-full bg-transparent text-black text-center text-xs px-1 py-1 focus:outline-none focus:bg-blue-50"
                    style={{ minHeight: 'unset', minWidth: 'unset' }}
                />
            </td>
            {/* OBSERVAÇÃO */}
            <td className="border border-black p-0" style={{ whiteSpace: 'nowrap' }}>
                <input
                    type="text"
                    value={reg.obs || ''}
                    onChange={e => onUpdate(idx, 'obs', e.target.value)}
                    disabled={bloqueado}
                    className="w-full bg-transparent text-black text-center text-xs px-1 py-1 focus:outline-none focus:bg-blue-50 whitespace-nowrap"
                    style={{ minHeight: 'unset', minWidth: 'unset' }}
                />
            </td>
            {/* CLIENTE */}
            <td className="border border-black p-0">
                <input
                    type="text"
                    value={reg.cliente || ''}
                    onChange={e => onUpdate(idx, 'cliente', e.target.value)}
                    disabled={bloqueado}
                    className="w-full bg-transparent text-black text-center text-xs px-1 py-1 focus:outline-none focus:bg-blue-50"
                    style={{ minHeight: 'unset', minWidth: 'unset' }}
                />
            </td>
            {/* PEDIDO */}
            <td className="border border-black p-0">
                <input
                    type="text"
                    value={reg.pedido || ''}
                    onChange={e => onUpdate(idx, 'pedido', e.target.value)}
                    disabled={bloqueado}
                    className="w-full bg-transparent text-black text-center text-xs px-1 py-1 focus:outline-none focus:bg-blue-50"
                    style={{ minHeight: 'unset', minWidth: 'unset' }}
                />
            </td>
        </tr>
    );
}

function NumInput({ value, onChange, disabled }) {
    // displayValue é SEMPRE a string exibida. Só sincroniza com prop quando não está focado.
    const [localValue, setLocalValue] = useState(() => {
        const v = value ?? 0;
        return String(v);
    });
    const focusedRef = useRef(false);

    // Sincroniza com prop externo APENAS quando não está focado
    useEffect(() => {
        if (!focusedRef.current) {
            const v = value ?? 0;
            setLocalValue(String(v));
        }
    }, [value]);

    const handleFocus = (e) => {
        focusedRef.current = true;
        // Seleciona todo o texto ao focar para facilitar substituição
        e.target.select();
    };

    const handleChange = (e) => {
        // Aceita qualquer digitação enquanto está focado, incluindo "0,5", "0.5", "."
        setLocalValue(e.target.value);
    };

    const handleBlur = () => {
        focusedRef.current = false;
        const raw = String(localValue).trim().replace(',', '.');
        const parsed = parseFloat(raw);
        const finalValue = isNaN(parsed) ? 0 : parsed;
        // Atualiza display e propaga para cima
        setLocalValue(String(finalValue));
        onChange(finalValue);
    };

    return (
        <input
            type="text"
            inputMode="decimal"
            value={localValue}
            onChange={handleChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); }}
            disabled={disabled}
            className="w-full bg-transparent text-black text-center text-xs px-0 py-1 focus:outline-none focus:bg-blue-50"
            style={{ minHeight: 'unset', minWidth: 'unset' }}
        />
    );
}

/* ====== ARQUIVO MORTO ====== */
function corPorUsuario(nome) {
    if (!nome) return 'bg-yellow-50';
    const cores = ['bg-yellow-50','bg-green-50','bg-blue-50','bg-purple-50','bg-pink-50','bg-orange-50','bg-teal-50','bg-cyan-50','bg-rose-50','bg-lime-50'];
    let hash = 0;
    for (let i = 0; i < nome.length; i++) hash = nome.charCodeAt(i) + ((hash << 5) - hash);
    return cores[Math.abs(hash) % cores.length];
}

function ArquivoMortoSecador({ folhas, folhaAtualId, isAdmin, isEncarregadoQualidade, user, onExcluir }) {
    const podeEditar = isAdmin || isEncarregadoQualidade;
    const pdfRef = useRef(null);
    const [secadorAberto, setSecadorAberto] = useState(null);
    const [folhaSelecionada, setFolhaSelecionada] = useState(null);
    const [abaDetalhe, setAbaDetalhe] = useState('principal');
    const [confirmarExclusao, setConfirmarExclusao] = useState(null);
    const [modoEdicao, setModoEdicao] = useState(false);
    const [salvandoEdicao, setSalvandoEdicao] = useState(false);
    const [folhaOriginal, setFolhaOriginal] = useState(null); // snapshot antes da edição
    const [showDashboardArq, setShowDashboardArq] = useState(false);

    const entrarModoEdicao = () => {
        setFolhaOriginal(JSON.parse(JSON.stringify(folhaSelecionada))); // deep copy
        setModoEdicao(true);
    };

    const excluirFolhaArquivo = async () => {
        if (!confirmarExclusao?.id) return;
        await base44.entities.FolhaQualidadeSecador.delete(confirmarExclusao.id);
        onExcluir(confirmarExclusao.id);
        setConfirmarExclusao(null);
        setFolhaSelecionada(null);
    };

    const salvarEdicaoArquivo = async () => {
        if (!folhaSelecionada?.id) return;
        setSalvandoEdicao(true);
        const registrosNorm = (folhaSelecionada.registros || []).map(r => normalizarRegistro(r));

        // Detecta células editadas comparando com o snapshot original
        const novasEditadas = new Set(folhaSelecionada.celulas_editadas || []);
        if (folhaOriginal) {
            (registrosNorm || []).forEach((reg, idx) => {
                const orig = (folhaOriginal.registros || [])[idx];
                if (!orig) return;
                Object.keys(reg).forEach(campo => {
                    if (reg[campo] !== orig[campo]) novasEditadas.add(`${idx}:${campo}`);
                });
            });
        }

        await base44.entities.FolhaQualidadeSecador.update(folhaSelecionada.id, {
            registros: registrosNorm,
            conferencia_laminas: folhaSelecionada.conferencia_laminas,
            nome_inspector: folhaSelecionada.nome_inspector,
            materiais_clientes: folhaSelecionada.materiais_clientes,
            editado_por: user?.nome_completo || user?.usuario || 'Encarregado',
            celulas_editadas: [...novasEditadas],
        });
        setSalvandoEdicao(false);
        setModoEdicao(false);
        setFolhaOriginal(null);
    };

    const updateFolhaSelecionada = (changes) => {
        setFolhaSelecionada(prev => ({ ...prev, ...changes }));
    };

    const updateRegistroArquivo = (horaIdx, campo, valor) => {
        setFolhaSelecionada(prev => {
            const novosRegistros = [...prev.registros];
            novosRegistros[horaIdx] = { ...novosRegistros[horaIdx], [campo]: valor };
            return { ...prev, registros: novosRegistros };
        });
    };

    // Agrupa folhas por secador
    const porSecador = SECADORES.reduce((acc, s) => {
        acc[s] = folhas.filter(f => f.secador === s).sort((a, b) => b.data.localeCompare(a.data));
        return acc;
    }, {});

    return (
        <div className="p-4">
            {/* Modal confirmar exclusão */}
            {confirmarExclusao && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-sm w-full mx-4 shadow-2xl">
                        <div className="flex items-center gap-3 mb-3">
                            <Trash2 className="w-6 h-6 text-red-500" />
                            <h3 className="text-lg font-bold text-slate-800">Excluir Folha?</h3>
                        </div>
                        <p className="text-slate-600 text-sm mb-1">
                            <span className="text-slate-800 font-semibold">{confirmarExclusao.secador}</span> — {confirmarExclusao.turno === 'noite' ? '🌙 Turno Noite' : '☀️ Turno Dia'} · {format(new Date(confirmarExclusao.data + 'T12:00:00'), 'dd/MM/yyyy')}
                        </p>
                        <p className="text-slate-400 text-xs mb-5">Todos os dados desta folha serão excluídos permanentemente.</p>
                        <div className="flex gap-3">
                            <button onClick={() => setConfirmarExclusao(null)} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex-1 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-sm font-semibold text-slate-700">
                                Cancelar
                            </button>
                            <button onClick={excluirFolhaArquivo} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2">
                                <Trash2 className="w-4 h-4" /> Excluir
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {folhaSelecionada ? (
                <div>
                    <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                        <button onClick={() => { setFolhaSelecionada(null); setModoEdicao(false); }} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-1 text-blue-600 hover:text-blue-700 text-sm">
                            ← Voltar
                        </button>
                        <div className="flex items-center gap-2">
                            <BotaoGerarPdf targetRef={pdfRef} fileName={`Secador_${folhaSelecionada.secador}_${folhaSelecionada.data}.pdf`} />
                            <button onClick={() => setShowDashboardArq(true)} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 rounded-lg text-xs text-white font-semibold transition-colors h-8">
                                <BarChart2 className="w-3 h-3" /> Dashboard
                            </button>
                            {podeEditar && !modoEdicao && (
                                <button onClick={entrarModoEdicao} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 rounded-lg text-xs text-white font-semibold transition-colors h-8">
                                    ✏️ Editar
                                </button>
                            )}
                            {podeEditar && modoEdicao && (
                                <button onClick={salvarEdicaoArquivo} disabled={salvandoEdicao} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-500 rounded-lg text-xs text-white font-semibold transition-colors h-8">
                                    {salvandoEdicao ? '...' : '💾 Salvar'}
                                </button>
                            )}
                            {podeEditar && modoEdicao && (
                                <button onClick={() => { setModoEdicao(false); setFolhaOriginal(null); }} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-200 hover:bg-slate-300 rounded-lg text-xs text-slate-700 transition-colors h-8">
                                    Cancelar
                                </button>
                            )}
                            {isAdmin && (
                                <button onClick={() => setConfirmarExclusao(folhaSelecionada)} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-red-50 border border-red-300 hover:border-red-400 rounded-lg text-xs text-red-600 hover:text-red-700 transition-colors h-8">
                                    <Trash2 className="w-3.5 h-3.5" /> Excluir
                                </button>
                            )}
                        </div>
                    </div>

                    {!modoEdicao ? (
                        <div className="mb-4 flex items-start gap-3 bg-amber-50 border border-amber-300 rounded-xl px-4 py-3">
                            <span className="text-xl">🔒</span>
                            <div>
                                <p className="text-amber-700 text-sm font-semibold">Modo somente leitura</p>
                                <p className="text-amber-600 text-xs mt-0.5">{podeEditar ? 'Clique em Editar para modificar esta folha.' : 'Para editar esta folha, solicite permissão a um administrador.'}</p>
                            </div>
                        </div>
                    ) : (
                        <div className="mb-4 flex items-start gap-3 bg-blue-50 border border-blue-300 rounded-xl px-4 py-3">
                            <span className="text-xl">✏️</span>
                            <div>
                                <p className="text-blue-700 text-sm font-semibold">Modo de edição ({isAdmin ? 'Admin' : 'Enc. Qualidade'})</p>
                                <p className="text-blue-600 text-xs mt-0.5">Você pode editar os dados desta folha. Clique em Salvar ao terminar.</p>
                            </div>
                        </div>
                    )}

                    <div className="flex items-center gap-2 mb-3 flex-wrap">
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold border border-green-300">{folhaSelecionada.secador}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${folhaSelecionada.turno === 'noite' ? 'bg-slate-100 text-slate-700' : 'bg-amber-100 text-amber-700'}`}>
                            {folhaSelecionada.turno === 'noite' ? '🌙 Noite' : '☀️ Dia'}
                        </span>
                        <span className="text-slate-500 text-xs">{format(new Date(folhaSelecionada.data + 'T12:00:00'), 'dd/MM/yyyy')}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${folhaSelecionada.status === 'finalizada' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                            {folhaSelecionada.status === 'finalizada' ? 'Finalizada' : 'Em andamento'}
                        </span>
                        {folhaSelecionada.editado_por && (
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-yellow-200 text-yellow-800 border border-yellow-400">
                                ✏️ {folhaSelecionada.editado_por}
                            </span>
                        )}
                    </div>

                    <div ref={pdfRef} className="bg-white p-2">
                        <CabecalhoPdfSecador folha={folhaSelecionada} />
                        <TabelaPrincipal folha={montarFolha(folhaSelecionada, folhaSelecionada.turno || 'dia')} onUpdateRegistro={modoEdicao ? updateRegistroArquivo : () => {}} onUpdateFolha={modoEdicao ? updateFolhaSelecionada : () => {}} bloqueado={!modoEdicao} celulasEditadas={folhaSelecionada.celulas_editadas || []} editadoPor={folhaSelecionada.editado_por || ''} />

                        <h3 className="text-sm font-bold text-slate-700 mt-6 mb-2 px-1">Largura / Umidade</h3>
                        <TabLarguraUmidade linhas={folhaSelecionada.conferencia_laminas || []} registros={folhaSelecionada.registros || []} onUpdate={modoEdicao ? (idx, campo, valor) => {
                            setFolhaSelecionada(prev => {
                                const novaConf = [...prev.conferencia_laminas];
                                novaConf[idx] = { ...novaConf[idx], [campo]: valor };
                                return { ...prev, conferencia_laminas: novaConf };
                            });
                        } : () => {}} onAddLinha={modoEdicao ? () => {
                            setFolhaSelecionada(prev => ({ ...prev, conferencia_laminas: [...(prev.conferencia_laminas || []), criarLinhaLamina()] }));
                        } : () => {}} bloqueado={!modoEdicao} />

                        <h3 className="text-sm font-bold text-slate-700 mt-6 mb-2 px-1">Conf. Lâminas (RQ-05)</h3>
                        <TabConferenciaLaminas linhas={folhaSelecionada.conferencia_laminas || []} registros={folhaSelecionada.registros || []} onUpdate={modoEdicao ? (idx, campo, valor) => {
                            setFolhaSelecionada(prev => {
                                const novaConf = [...prev.conferencia_laminas];
                                novaConf[idx] = { ...novaConf[idx], [campo]: valor };
                                return { ...prev, conferencia_laminas: novaConf };
                            });
                        } : () => {}} onAddLinha={modoEdicao ? () => {
                            setFolhaSelecionada(prev => ({ ...prev, conferencia_laminas: [...(prev.conferencia_laminas || []), criarLinhaLamina()] }));
                        } : () => {}} bloqueado={!modoEdicao} rqInfo={(folhaSelecionada.data || '') >= DATA_NOVOS_RQ ? 'RQ-05 · Revisão: 07 · Data: 24/09/2026 · Aprovado: Tayrine' : 'RQ-05 · Revisão: 06 · Data: 14/08/2024 · Aprovado: Tayrine'} />

                        <div className="flex justify-end mt-6 pr-8">
                            {folhaSelecionada.assinatura_registrada ? (
                                <div className="inline-block">
                                    <AssinaturaFolha entidade="secador" registroId={folhaSelecionada.id} className="h-20" />
                                    <div className="border-t-2 border-slate-500 pt-1 mt-1">
                                        <p className="text-xs text-slate-600">Assinatura responsável do setor</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="inline-block border-t-2 border-slate-500 pt-1 px-16">
                                    <p className="text-xs text-slate-600">Assinatura responsável do setor</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Dashboard com gráficos da folha arquivada */}
                    {showDashboardArq && (
                        <DashboardQualidadeSecador
                            folhas={[folhaSelecionada]}
                            folhaAtual={folhaSelecionada}
                            onClose={() => setShowDashboardArq(false)}
                        />
                    )}
                </div>
            ) : (
                <>
                    <h2 className="text-lg font-bold text-slate-800 mb-4">📁 Arquivo Morto — Secador</h2>
                    {folhas.length === 0 ? (
                        <p className="text-slate-400 text-center py-12">Nenhuma folha registrada.</p>
                    ) : (
                        <div className="grid gap-3">
                            {SECADORES.map(secador => {
                                const lista = porSecador[secador];
                                if (lista.length === 0) return null;
                                const aberto = secadorAberto === secador;
                                return (
                                    <div key={secador} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                                        <button
                                            onClick={() => setSecadorAberto(aberto ? null : secador)}
                                            style={{ minHeight: 'unset', minWidth: 'unset' }}
                                            className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-50 transition-colors"
                                        >
                                            <div className="flex items-center gap-3">
                                                <span className="text-sm font-bold text-slate-800">{secador}</span>
                                                <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">{lista.length} folha{lista.length > 1 ? 's' : ''}</span>
                                            </div>
                                            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${aberto ? 'rotate-180' : ''}`} />
                                        </button>
                                        {aberto && (
                                            <div className="border-t border-slate-200 divide-y divide-slate-100">
                                                {lista.map(f => (
                                                    <button
                                                        key={f.id}
                                                        onClick={() => { setFolhaSelecionada(f); setAbaDetalhe('principal'); }}
                                                        style={{ minHeight: 'unset', minWidth: 'unset' }}
                                                        className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-50 transition-colors text-left"
                                                    >
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <span className="text-sm font-medium text-slate-800">{format(new Date(f.data + 'T12:00:00'), 'dd/MM/yyyy')}</span>
                                                            <span className={`text-xs px-2 py-0.5 rounded-full ${f.turno === 'noite' ? 'bg-slate-100 text-slate-700' : 'bg-amber-100 text-amber-700'}`}>
                                                                {f.turno === 'noite' ? '🌙 Noite' : '☀️ Dia'}
                                                            </span>
                                                            {f.id === folhaAtualId && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full border border-green-300">Hoje</span>}
                                                            {f.nome_inspector && <span className="text-xs text-slate-400">{f.nome_inspector}</span>}
                                                            {f.editado_por && <span className="text-xs text-yellow-600 bg-yellow-50 px-1.5 py-0.5 rounded-full border border-yellow-200" title={`Editado por ${f.editado_por}`}>✏️</span>}
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <span className={`text-xs px-2 py-0.5 rounded-full ${f.status === 'finalizada' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                                                {f.status === 'finalizada' ? 'Finalizada' : 'Em andamento'}
                                                            </span>
                                                            <FileText className="w-4 h-4 text-slate-400" />
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}