import React, { useState, useEffect, useRef, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Plus, FileText, AlertCircle, CheckCircle2, Loader2, BarChart2, ChevronDown, X, Trash2 } from 'lucide-react';
import DashboardQualidade from '@/components/laminacao/DashboardQualidade.jsx';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import TabConferenciaLaminas from '@/components/laminacao/TabConferenciaLaminas';
import DropdownEditavel from '@/components/laminacao/DropdownEditavel';
import AssinaturaModal from '@/components/qualidade-acabamento/AssinaturaModal';

const TORNOS = ['BENECK 1', 'BENECK 2', 'PET 1', 'PET 2', 'PET 5', 'TORNO 6'];
const BACKUP_PREFIX = 'laminacao_backup_';
const TORNO_ATIVO_KEY = 'laminacao_torno_ativo';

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

// Horas do turno DIA: 07:00 até 17:00 (11 horas)
const HORAS_DIA = ['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00'];
// Horas do turno NOITE: 18:00 até 06:00 (13 horas)
const HORAS_NOITE = ['18:00','19:00','20:00','21:00','22:00','23:00','00:00','01:00','02:00','03:00','04:00','05:00','06:00'];

function getHorasByTurno(turno) {
    return turno === 'noite' ? HORAS_NOITE : HORAS_DIA;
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
        obs: '', obs2: '', obs3: '', obs4: '', obs5: '', responsavel: '', material: ''
    };
}

function criarLinhaLamina(hora, data_registro) {
    const obj = { responsavel: 'N/D', material: 'N/D', contrato: 'N/D', hora: hora || '', data_registro: data_registro || '' };
    for (let i = 1; i <= 20; i++) obj[`lamina_${String(i).padStart(2, '0')}`] = 0;
    return obj;
}

function normalizarRegistro(reg) {
    // Garante que campos numéricos nunca fiquem null/undefined
    const numericos = ['esp_freq','esp_minima','esp_maxima','comp','comp2','larg_freq','larg_minima','larg_maxima',
        'esquadro','esquadro2','temp_minima','temp_maxima',
        'cab1_p1','cab1_p2','cab1_p3','cab1_p4','cab1_p5','cab1_p6',
        'cab2_p1','cab2_p2','cab2_p3','cab2_p4','cab2_p5','cab2_p6',
        'larg1_p1','larg1_p2','larg1_p3','larg1_p4','larg1_p5','larg1_p6','larg1_p7','larg1_p8',
        'larg2_p1','larg2_p2','larg2_p3','larg2_p4','larg2_p5','larg2_p6','larg2_p7','larg2_p8'];
    const norm = { ...reg };
    numericos.forEach(k => { if (norm[k] == null) norm[k] = 0; });
    return norm;
}

function montarFolha(folhaDB, turno) {
    const horas = getHorasByTurno(turno || 'dia');
    const registros = horas.map(hora => {
        const existente = (folhaDB.registros || []).find(r => r.hora === hora);
        return existente ? normalizarRegistro(existente) : criarRegistroVazio(hora);
    });
    const dataFormatada = format(new Date(), 'dd/MMM', { locale: ptBR });
    const conferencia = (folhaDB.conferencia_laminas?.length > 0)
        ? folhaDB.conferencia_laminas
        : horas.map(h => criarLinhaLamina(h, dataFormatada));
    return { ...folhaDB, registros, conferencia_laminas: conferencia };
}

export default function QualidadeLaminacao() {
    const [folhas, setFolhas] = useState([]);         // todas as folhas
    const [tornoAtivo, setTornoAtivo] = useState(() => {
        try { return localStorage.getItem(TORNO_ATIVO_KEY) || 'BENECK 1'; }
        catch { return 'BENECK 1'; }
    });
    const [folhaAtual, setFolhaAtual] = useState(null);        // folha do torno ativo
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
    const saveTimeout = useRef(null);
    // Ref para sempre ter acesso à folhaAtual mais recente dentro do debounce
    const folhaAtualRef = useRef(null);

    useEffect(() => {
        const u = localStorage.getItem('usuarioLogado');
        if (u) setUser(JSON.parse(u));
    }, []);

    // Persiste o torno ativo para recuperação após reload
    useEffect(() => {
        try { localStorage.setItem(TORNO_ATIVO_KEY, tornoAtivo); } catch {}
    }, [tornoAtivo]);

    const carregarFolhas = useCallback(async () => {
        setLoading(true);
        try {
            // Busca 1000 registros para garantir que o arquivo morto tenha histórico completo
            const todas = await base44.entities.FolhaQualidadeLaminacao.list('-created_date', 1000);
            setFolhas(todas);
        } catch (e) {
            console.error(e);
        }
        setLoading(false);
    }, []);

    useEffect(() => { carregarFolhas(); }, [carregarFolhas]);

    // Assinatura em tempo real — NÃO sobrescreve folhaAtual enquanto há edições pendentes
    useEffect(() => {
        const unsubscribe = base44.entities.FolhaQualidadeLaminacao.subscribe((event) => {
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

    // Sincroniza folhaAtual com folhas — reage tanto à troca de torno quanto ao carregamento/atualização de folhas
    useEffect(() => {
        const hoje = format(new Date(), 'yyyy-MM-dd');
        const folhaDoTorno = folhas.find(f => f.data === hoje && f.torno === tornoAtivo && f.status === 'em_andamento');
        if (folhaDoTorno) {
            setFolhaAtual(prev => {
                // Se já está editando essa folha, NÃO substitui (preserva edições locais)
                if (prev && prev.id === folhaDoTorno.id) return prev;
                // Verifica se há backup local com dados não salvos
                const backup = carregarBackup(folhaDoTorno.id);
                if (backup) {
                    console.log('📦 Restaurando backup local de', folhaDoTorno.torno, '— dados recuperados!');
                    setAlteracoesPendentes(true);
                    // Também atualiza folhas com a versão do backup
                    const folhaRestaurada = montarFolha(backup, backup.turno || 'dia');
                    setFolhas(prevFolhas => prevFolhas.map(f => f.id === folhaRestaurada.id ? folhaRestaurada : f));
                    return folhaRestaurada;
                }
                return montarFolha(folhaDoTorno, folhaDoTorno.turno || 'dia');
            });
        } else {
            setFolhaAtual(prev => {
                // Se não achou folha, mas já existe folhaAtual que casa com o torno ativo (ex: durante salvamento),
                // mantém a folha atual em vez de mostrar "Sem folha aberta"
                if (prev && prev.torno === tornoAtivo && prev.status === 'em_andamento') return prev;
                return null;
            });
        }
    }, [tornoAtivo, folhas]);

    const criarNovaFolha = async (torno, turno) => {
        const hoje = format(new Date(), 'yyyy-MM-dd');
        const horas = getHorasByTurno(turno);
        const dataFormatada = format(new Date(), 'dd/MMM', { locale: ptBR });
        const registros = horas.map(h => criarRegistroVazio(h));
        const conferencia = horas.map(h => criarLinhaLamina(h, dataFormatada));
        const nova = await base44.entities.FolhaQualidadeLaminacao.create({
            data: hoje,
            torno,
            turno,
            nome_inspector: '',
            status: 'em_andamento',
            registros,
            conferencia_laminas: conferencia
        });
        const novaCompleta = montarFolha({ ...nova, torno, turno }, turno);
        setFolhas(prev => [novaCompleta, ...prev]);
        setTornoAtivo(torno);
        setShowNovaFolha(false);
        setAba('principal');
    };

    const salvarAuto = useCallback((folhaParaSalvar) => {
        if (!folhaParaSalvar?.id) return;
        if (saveTimeout.current) clearTimeout(saveTimeout.current);

        saveTimeout.current = setTimeout(async () => {
            // Usa a ref para pegar a versão mais atualizada caso o usuário tenha continuado digitando
            const folha = folhaAtualRef.current?.id === folhaParaSalvar.id
                ? folhaAtualRef.current
                : folhaParaSalvar;

            setSalvando(true);
            try {
                // Normaliza registros antes de salvar (null → 0)
                const registrosNorm = folha.registros.map(r => normalizarRegistro(r));
                await base44.entities.FolhaQualidadeLaminacao.update(folha.id, {
                    nome_inspector: folha.nome_inspector,
                    cliente: folha.cliente,
                    registros: registrosNorm,
                    conferencia_laminas: folha.conferencia_laminas,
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
        }, 400);  // debounce reduzido de 800ms → 400ms para salvar mais rápido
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
            } else {
                regAtual.esp_freq = 0; regAtual.esp_minima = 0; regAtual.esp_maxima = 0;
            }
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
        await base44.entities.FolhaQualidadeLaminacao.delete(folhaAtual.id);
        limparBackup(folhaAtual.id);
        setFolhas(prev => prev.filter(f => f.id !== folhaAtual.id));
        setFolhaAtual(null);
        setConfirmarExclusao(false);
    };

    const finalizarComAssinatura = async (assinaturaDataUrl) => {
        if (!folhaAtual?.id) return;
        // Faz upload da assinatura
        let assinatura_url = '';
        try {
            const file = await fetch(assinaturaDataUrl).then(r => r.blob());
            const fileObj = new File([file], 'assinatura_laminacao.png', { type: 'image/png' });
            const { file_url } = await base44.integrations.Core.UploadFile({ file: fileObj });
            assinatura_url = file_url;
        } catch (e) { console.error(e); }

        const atualizada = { ...folhaAtual, status: 'finalizada', assinatura_url };
        await base44.entities.FolhaQualidadeLaminacao.update(folhaAtual.id, { status: 'finalizada', assinatura_url });
        // Remove do estado local (some da tela principal)
        setFolhas(prev => prev.map(f => f.id === atualizada.id ? atualizada : f));
        setFolhaAtual(null);
        setShowAssinatura(false);
    };

    const isAdmin = user?.tipo === 'admin';
    const bloqueado = folhaAtual?.status === 'finalizada' && !isAdmin;
    const hoje = format(new Date(), 'yyyy-MM-dd');

    // Folhas de hoje abertas (em_andamento) — finalizadas somem da tela principal
    const folhasHoje = folhas.filter(f => f.data === hoje && f.status === 'em_andamento');
    const tornosComFolha = folhasHoje.map(f => f.torno);
    
    // Arquivo morto: TODAS as folhas (incluindo finalizadas de todos os dias)
    const folhasArquivo = folhas.filter(f => f.status === 'finalizada' || f.data !== hoje);

    if (loading) return (
        <div className="flex items-center justify-center min-h-screen bg-slate-900">
            <Loader2 className="w-10 h-10 text-green-400 animate-spin" />
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-900 text-white" style={{ touchAction: 'pan-x pan-y', overscrollBehavior: 'auto', overflowY: 'auto' }}>
            {/* Header */}
            <div className="bg-slate-800 border-b border-slate-700 px-4 py-3 sticky top-0 z-20">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-3">
                        <div>
                            <h1 className="text-lg font-bold text-green-400">Qualidade — Laminação</h1>
                            <p className="text-xs text-slate-400">
                                {folhaAtual
                                    ? `${folhaAtual.torno} · Turno ${folhaAtual.turno === 'noite' ? 'Noite' : 'Dia'} · ${format(new Date(folhaAtual.data + 'T12:00:00'), 'dd/MM/yyyy')}`
                                    : `${tornoAtivo} — Sem folha hoje`}
                            </p>
                        </div>
                        {salvando && <Loader2 className="w-4 h-4 text-yellow-400 animate-spin" />}
                        {salvoOk && <CheckCircle2 className="w-4 h-4 text-green-400" />}
                        {alteracoesPendentes && !salvando && !salvoOk && (
                            <span className="text-[10px] bg-yellow-900/70 text-yellow-300 px-2 py-0.5 rounded-full font-semibold animate-pulse">
                                💾 Salvando...
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                        {/* Botão + Nova Folha com dropdown de tornos */}
                        {/* qualquer usuario pode criar folha */}
                        {true && (
                            <div className="relative">
                                <button
                                    onClick={() => setShowNovaFolha(v => !v)}
                                    style={{ minHeight: 'unset', minWidth: 'unset' }}
                                    className="flex items-center gap-1.5 px-3 py-2 bg-green-600 hover:bg-green-700 rounded-lg text-sm font-semibold"
                                >
                                    <Plus className="w-4 h-4" /> Nova Folha
                                    <ChevronDown className="w-3.5 h-3.5" />
                                </button>
                                {showNovaFolha && (
                                    <div className="absolute right-0 top-full mt-1 bg-slate-800 border border-slate-600 rounded-xl shadow-2xl z-50 min-w-[220px] overflow-hidden">
                                        <div className="px-3 py-2 border-b border-slate-700 flex items-center justify-between">
                                            <span className="text-xs text-slate-400 font-semibold">SELECIONE O TORNO</span>
                                            <button onClick={() => setShowNovaFolha(false)} style={{ minHeight: 'unset', minWidth: 'unset' }} className="text-slate-400 hover:text-white">
                                                <X className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                        {TORNOS.map(torno => {
                                            const jaExiste = tornosComFolha.includes(torno);
                                            return (
                                                <div key={torno}>
                                                    {!jaExiste ? (
                                                        <div className="border-b border-slate-700/50 last:border-0">
                                                            <div className="px-3 py-1.5 text-xs text-slate-500 font-semibold">{torno}</div>
                                                            <div className="flex">
                                                                <button
                                                                    onClick={() => criarNovaFolha(torno, 'dia')}
                                                                    style={{ minHeight: 'unset', minWidth: 'unset' }}
                                                                    className="flex-1 px-3 py-2 text-sm text-left hover:bg-slate-700 text-yellow-300 font-medium transition-colors"
                                                                >
                                                                    ☀️ Turno Dia <span className="text-[11px] text-slate-400 block">07:00–17:00</span>
                                                                </button>
                                                                <button
                                                                    onClick={() => criarNovaFolha(torno, 'noite')}
                                                                    style={{ minHeight: 'unset', minWidth: 'unset' }}
                                                                    className="flex-1 px-3 py-2 text-sm text-left hover:bg-slate-700 text-blue-300 font-medium transition-colors border-l border-slate-700"
                                                                >
                                                                    🌙 Turno Noite <span className="text-[11px] text-slate-400 block">18:00–06:00</span>
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="px-3 py-2 flex items-center justify-between border-b border-slate-700/50 last:border-0 opacity-50">
                                                            <span className="text-sm text-slate-400">{torno}</span>
                                                            <span className="text-xs bg-green-800 text-green-300 px-2 py-0.5 rounded-full">Já criado</span>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}
                        {folhaAtual && folhaAtual.status === 'em_andamento' && (
                            <button onClick={() => setShowAssinatura(true)} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-1.5 px-3 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-sm font-semibold">
                                ✓ Finalizar
                            </button>
                        )}
                        {folhaAtual && isAdmin && (
                            <button onClick={() => setConfirmarExclusao(true)} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-1.5 px-3 py-2 bg-slate-700 hover:bg-red-900 border border-slate-600 hover:border-red-700 rounded-lg text-sm text-red-400 hover:text-red-300 transition-colors">
                                <Trash2 className="w-4 h-4" />
                            </button>
                        )}
                        {folhaAtual && (
                            <button onClick={() => setShowDashboard(true)} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-1.5 px-3 py-2 bg-indigo-700 hover:bg-indigo-600 rounded-lg text-sm font-semibold">
                                <BarChart2 className="w-4 h-4" /> Dashboard
                            </button>
                        )}
                    </div>
                </div>

                {/* Seletor de Tornos — navegação rápida */}
                <div className="flex gap-1.5 mt-3 flex-wrap">
                    {TORNOS.map(torno => {
                        const temFolha = tornosComFolha.includes(torno);
                        const folhaTorno = folhasHoje.find(f => f.torno === torno);
                        const isAtivo = torno === tornoAtivo;
                        return (
                            <button
                                key={torno}
                                onClick={() => { setTornoAtivo(torno); setAba('principal'); }}
                                style={{ minHeight: 'unset', minWidth: 'unset' }}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-150 border relative ${
                                    isAtivo
                                        ? 'bg-green-600 text-white border-green-500 shadow-lg shadow-green-900/40'
                                        : temFolha
                                            ? 'bg-slate-700 text-green-300 border-slate-500 hover:bg-slate-600'
                                            : 'bg-slate-800 text-slate-500 border-slate-700 hover:bg-slate-700'
                                }`}
                            >
                                {torno}
                                {temFolha && (
                                    <span className={`ml-1.5 text-[9px] ${folhaTorno?.turno === 'noite' ? 'text-blue-300' : 'text-yellow-300'}`}>
                                        {folhaTorno?.turno === 'noite' ? '🌙' : '☀️'}
                                        {folhaTorno?.status === 'finalizada' ? '✓' : ''}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>

                {/* Abas */}
                <div className="flex gap-1 mt-2">
                    {[
                        { key: 'principal', label: 'Controle Principal' },
                        { key: 'laminas', label: 'Conf. Lâminas (RQ-04)' },
                        { key: 'arquivo', label: '📁 Arquivo Morto' },
                    ].map(a => (
                        <button key={a.key} onClick={() => setAba(a.key)}
                            style={{ minHeight: 'unset', minWidth: 'unset' }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${aba === a.key ? 'bg-slate-500 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>
                            {a.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Dashboard Modal */}
            {showDashboard && folhaAtual && (
                <DashboardQualidade folha={folhaAtual} onClose={() => setShowDashboard(false)} />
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
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
                    <div className="bg-slate-800 border border-slate-600 rounded-2xl p-6 max-w-sm w-full mx-4 shadow-2xl">
                        <div className="flex items-center gap-3 mb-3">
                            <Trash2 className="w-6 h-6 text-red-400" />
                            <h3 className="text-lg font-bold text-white">Excluir Folha?</h3>
                        </div>
                        <p className="text-slate-400 text-sm mb-1">
                            <span className="text-green-400 font-semibold">{folhaAtual?.torno}</span> — {folhaAtual?.turno === 'noite' ? '🌙 Turno Noite' : '☀️ Turno Dia'}
                        </p>
                        <p className="text-slate-500 text-xs mb-5">Todos os dados desta folha serão excluídos permanentemente.</p>
                        <div className="flex gap-3">
                            <button onClick={() => setConfirmarExclusao(false)} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex-1 px-4 py-2.5 bg-slate-700 hover:bg-slate-600 rounded-xl text-sm font-semibold text-slate-300">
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
                <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
                    <AlertCircle className="w-16 h-16 text-yellow-400" />
                    <p className="text-slate-300 text-lg font-medium">{tornoAtivo} — Sem folha aberta hoje</p>
                    <div className="flex gap-3">
                        <button onClick={() => criarNovaFolha(tornoAtivo, 'dia')} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-2 px-5 py-3 bg-yellow-600 hover:bg-yellow-700 rounded-xl text-sm font-bold">
                            ☀️ Turno Dia (07:00–17:00)
                        </button>
                        <button onClick={() => criarNovaFolha(tornoAtivo, 'noite')} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-2 px-5 py-3 bg-blue-700 hover:bg-blue-800 rounded-xl text-sm font-bold">
                            🌙 Turno Noite (18:00–06:00)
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
            ) : aba === 'arquivo' ? (
                <ArquivoMortoLaminacao folhas={folhasArquivo} folhaAtualId={folhaAtual?.id} isAdmin={isAdmin} onExcluir={(id) => setFolhas(prev => prev.filter(f => f.id !== id))} />
            ) : null}
        </div>
    );
}

/* ====== TABELA PRINCIPAL ====== */
function TabelaPrincipal({ folha, onUpdateRegistro, onUpdateFolha, bloqueado }) {
    const [cabecalhoExpandido, setCabecalhoExpandido] = React.useState(true);
    
    return (
        <div className="p-3" style={{ touchAction: 'pan-x pan-y', overflowX: 'hidden' }}>
            {/* Cabeçalho da folha - Colapsável */}
            <div className={`bg-slate-800 rounded-xl mb-2 sticky top-0 z-30 transition-all ${cabecalhoExpandido ? '' : 'scale-95 origin-top'}`}>
                <button
                    onClick={() => setCabecalhoExpandido(!cabecalhoExpandido)}
                    style={{ minHeight: 'unset', minWidth: 'unset' }}
                    className={`w-full flex items-center justify-between rounded-xl transition-colors ${cabecalhoExpandido ? 'px-3 py-2 hover:bg-slate-700/50' : 'px-2 py-1.5 hover:bg-slate-700/30'}`}
                >
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-1.5 bg-green-700 rounded-lg text-xs font-bold text-white whitespace-nowrap">{folha.torno}</span>
                        <span className={`px-2 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${folha.turno === 'noite' ? 'bg-blue-800 text-blue-200' : 'bg-yellow-700 text-yellow-200'}`}>
                            {folha.turno === 'noite' ? '🌙' : '☀️'} {folha.turno === 'noite' ? 'Noite' : 'Dia'}
                        </span>
                        {folha.nome_inspector && (
                            <span className="text-slate-300 text-xs truncate max-w-[150px]">📋 {folha.nome_inspector}</span>
                        )}
                    </div>
                    <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform flex-shrink-0 ${cabecalhoExpandido ? 'rotate-180' : ''}`} />
                </button>
                
                {cabecalhoExpandido && (
                    <div className="border-t border-slate-700 p-3 flex flex-wrap gap-3 items-end">
                        <div className="min-w-[160px]">
                            <label className="text-xs text-slate-400 block mb-1">Nome do Inspetor</label>
                            <input
                                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500"
                                value={folha.nome_inspector || ''}
                                onChange={e => onUpdateFolha({ nome_inspector: e.target.value })}
                                disabled={bloqueado}
                                placeholder="Nome..."
                            />
                        </div>
                        {[0, 1, 2].map(i => {
                            const mc = (folha.materiais_clientes || [])[i] || { material: '', cliente: '' };
                            return (
                                <div key={i} className="flex items-end gap-2 bg-slate-700/50 rounded-lg px-3 py-2 border border-slate-600">
                                    <div>
                                        <label className="text-xs text-slate-400 block mb-1">Material {i + 1}</label>
                                        <input
                                            className="w-28 bg-slate-700 border border-slate-600 rounded-lg px-2 py-1.5 text-sm text-white focus:outline-none focus:border-green-500"
                                            value={mc.material}
                                            onChange={e => {
                                                const arr = [...(folha.materiais_clientes || [{},{},{}])];
                                                while (arr.length <= i) arr.push({});
                                                arr[i] = { ...arr[i], material: e.target.value };
                                                onUpdateFolha({ materiais_clientes: arr });
                                            }}
                                            disabled={bloqueado}
                                            placeholder="Material..."
                                        />
                                    </div>
                                    <div>
                                        <label className="text-xs text-slate-400 block mb-1">Cliente {i + 1}</label>
                                        <input
                                            className="w-28 bg-slate-700 border border-slate-600 rounded-lg px-2 py-1.5 text-sm text-white focus:outline-none focus:border-green-500"
                                            value={mc.cliente}
                                            onChange={e => {
                                                const arr = [...(folha.materiais_clientes || [{},{},{}])];
                                                while (arr.length <= i) arr.push({});
                                                arr[i] = { ...arr[i], cliente: e.target.value };
                                                onUpdateFolha({ materiais_clientes: arr });
                                            }}
                                            disabled={bloqueado}
                                            placeholder="Cliente..."
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Tabela de registros por hora */}
            <div style={{ overflowX: 'scroll', overflowY: 'auto', width: '100%', maxHeight: cabecalhoExpandido ? 'calc(100vh - 380px)' : 'calc(100vh - 260px)', WebkitOverflowScrolling: 'touch', touchAction: 'pan-x pan-y', msOverflowStyle: '-ms-autohiding-scrollbar', position: 'relative' }} className="rounded-xl">
                <table className="text-xs border-collapse" style={{ minWidth: '2790px', tableLayout: 'fixed', width: '2790px' }}>
                    <colgroup>
                        <col style={{ width: '50px' }} /><col style={{ width: '50px' }} />
                        <col style={{ width: '50px' }} /><col style={{ width: '50px' }} /><col style={{ width: '50px' }} />
                        <col style={{ width: '50px' }} /><col style={{ width: '50px' }} />
                        <col style={{ width: '50px' }} /><col style={{ width: '50px' }} /><col style={{ width: '50px' }} />
                        <col style={{ width: '50px' }} /><col style={{ width: '50px' }} />
                        <col style={{ width: '50px' }} /><col style={{ width: '50px' }} />
                        {[...Array(6)].map((_, i) => <col key={`cc1${i}`} style={{ width: '50px' }} />)}
                        {[...Array(6)].map((_, i) => <col key={`cc2${i}`} style={{ width: '50px' }} />)}
                        {[...Array(6)].map((_, i) => <col key={`cl1${i}`} style={{ width: '50px' }} />)}
                        {[...Array(6)].map((_, i) => <col key={`cl2${i}`} style={{ width: '50px' }} />)}
                        <col style={{ width: '150px' }} /><col style={{ width: '150px' }} /><col style={{ width: '150px' }} /><col style={{ width: '150px' }} /><col style={{ width: '150px' }} />
                    </colgroup>
                    <thead style={{ position: 'sticky', top: 0, zIndex: 30 }}>
                        <tr className="bg-slate-700">
                            <th className="px-1 py-2 text-center text-slate-300 border border-slate-600 whitespace-nowrap sticky left-0 z-20 bg-slate-900 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.3)]">HORA</th>
                            <th className="px-1 py-2 text-center text-slate-300 border border-slate-600 whitespace-nowrap sticky left-[50px] z-20 bg-slate-900 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.3)]">DATA</th>
                            <th colSpan={3} className="px-2 py-1 text-center bg-blue-900/60 border-2 border-blue-400 text-blue-200 font-bold whitespace-nowrap">VARIAÇÃO ESP</th>
                            <th colSpan={2} className="px-1 py-2 text-center text-slate-300 border-2 border-slate-400 whitespace-nowrap">COMP</th>
                            <th colSpan={3} className="px-2 py-1 text-center bg-green-900/50 border-2 border-green-400 text-green-200 font-bold whitespace-nowrap">Dimensões:</th>
                            <th colSpan={2} className="px-1 py-2 text-center text-slate-300 border-2 border-slate-400 whitespace-nowrap">ESQUADRO</th>
                            <th colSpan={2} className="px-2 py-1 text-center bg-orange-900/40 border-2 border-orange-400 text-orange-300 leading-tight">TEMPERATURA</th>
                            <th colSpan={6} className="px-2 py-1 text-center bg-green-900/40 border-2 border-slate-400 text-green-300 leading-tight">(1ª) ESPESSURA DE 6 PONTOS NA CABECEIRA DA LÂMINA</th>
                            <th colSpan={6} className="px-2 py-1 text-center bg-teal-900/40 border-2 border-teal-400 text-teal-300 leading-tight">(2ª) ESPESSURA DE 6 PONTOS NA CABECEIRA DA LÂMINA</th>
                            <th colSpan={6} className="px-2 py-1 text-center bg-yellow-900/40 border-2 border-slate-400 text-yellow-300 leading-tight">(1ª) 6 PONTOS NA LARGURA DA LÂMINA</th>
                            <th colSpan={6} className="px-2 py-1 text-center bg-pink-900/40 border-2 border-pink-400 text-pink-300 leading-tight">(2ª) 6 PONTOS NA LARGURA DA LÂMINA</th>
                            <th colSpan={5} className="px-1 py-2 text-center text-slate-300 border border-slate-600">OBS</th>
                        </tr>
                        <tr className="bg-slate-700/60 text-[10px]">
                            <th className="border border-slate-600 sticky left-0 z-20 bg-slate-900 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.3)]"></th>
                            <th className="border border-slate-600 sticky left-[50px] z-20 bg-slate-900 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.3)]"></th>
                            <th className="px-1 py-1 border-2 border-slate-400 text-blue-200">ESP. FREQ.</th>
                            <th className="px-1 py-1 border-2 border-slate-400 text-blue-200">ESP. MÍN.</th>
                            <th className="px-1 py-1 border-2 border-slate-400 text-blue-200">ESP. MÁX.</th>
                            <th className="px-1 py-1 border-2 border-slate-400 text-slate-300"></th>
                            <th className="px-1 py-1 border-2 border-slate-400 text-slate-300"></th>
                            <th className="px-1 py-1 border-2 border-slate-400 text-green-200">LARG FREQ.</th>
                            <th className="px-1 py-1 border-2 border-slate-400 text-green-200">LARG MÍN.</th>
                            <th className="px-1 py-1 border-2 border-slate-400 text-green-200">LARG MÁX.</th>
                            <th className="border-2 border-slate-400"></th>
                            <th className="border-2 border-slate-400"></th>
                            <th className="px-1 py-1 border-2 border-slate-400 text-orange-200">MÍN</th>
                            <th className="px-1 py-1 border-2 border-slate-400 text-orange-200">MÁX</th>
                            {[...Array(6)].map((_, i) => <th key={`c1${i}`} className="px-1 py-1 border-2 border-slate-400 text-green-200">P{i+1}</th>)}
                            {[...Array(6)].map((_, i) => <th key={`c2${i}`} className="px-1 py-1 border-2 border-slate-400 text-teal-200">P{i+1}</th>)}
                            {[...Array(6)].map((_, i) => <th key={`l1${i}`} className="px-1 py-1 border-2 border-slate-400 text-yellow-200">P{i+1}</th>)}
                            {[...Array(6)].map((_, i) => <th key={`l2${i}`} className="px-1 py-1 border-2 border-slate-400 text-pink-200">P{i+1}</th>)}
                            {[1,2,3,4,5].map(n => <th key={`obs${n}`} className="border border-slate-600 text-slate-400 text-[10px] px-1">OBS {n}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {folha.registros.map((reg, idx) => (
                            <LinhaRegistro key={reg.hora} reg={reg} idx={idx} onUpdate={onUpdateRegistro} bloqueado={bloqueado} />
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Campo de Observação Geral */}
            <div className="mt-3 bg-slate-800 border border-slate-700 rounded-xl p-3">
                <label className="text-xs text-slate-400 font-semibold block mb-1.5">OBS:</label>
                <textarea
                    value={folha.obs_geral || ''}
                    onChange={e => onUpdateFolha({ obs_geral: e.target.value })}
                    disabled={bloqueado}
                    placeholder="Observações..."
                    rows={3}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500 resize-none placeholder-slate-500"
                    style={{ minHeight: 'unset', minWidth: 'unset' }}
                />
            </div>
        </div>
    );
}

const HORARIOS_OBS = (() => {
    const h = [];
    for (let hora = 7; hora <= 17; hora++) {
        h.push(`${String(hora).padStart(2,'0')}:00`);
        if (hora < 17) h.push(`${String(hora).padStart(2,'0')}:30`);
    }
    return h;
})();

function LinhaRegistro({ reg, idx, onUpdate, bloqueado }) {
    const campos = [
        'esp_freq', 'esp_minima', 'esp_maxima',
        'comp', 'comp2',
        'larg_freq', 'larg_minima', 'larg_maxima',
        'esquadro', 'esquadro2', 'temp_minima', 'temp_maxima',
        'cab1_p1','cab1_p2','cab1_p3','cab1_p4','cab1_p5','cab1_p6',
        'cab2_p1','cab2_p2','cab2_p3','cab2_p4','cab2_p5','cab2_p6',
        'larg1_p1','larg1_p2','larg1_p3','larg1_p4','larg1_p5','larg1_p6',
        'larg2_p1','larg2_p2','larg2_p3','larg2_p4','larg2_p5','larg2_p6',
    ];
    const camposReadOnly = new Set(['esp_freq', 'esp_minima', 'esp_maxima']);
    const bgRow = idx % 2 === 0 ? 'bg-slate-800' : 'bg-slate-800/50';
    const horaNum = parseInt(reg.hora?.split(':')[0] || '0', 10);
    const ate17h = horaNum <= 17;
    
    const getBorderClass = (campo) => {
        if (!ate17h) return 'border-2 border-slate-400';
        const colsEspecial = ['esp_freq','esp_minima','esp_maxima','larg_freq','larg_minima','larg_maxima','temp_minima','temp_maxima','cab2_p1','cab2_p2','cab2_p3','cab2_p4','cab2_p5','cab2_p6','larg2_p1','larg2_p2','larg2_p3','larg2_p4','larg2_p5','larg2_p6'];
        return colsEspecial.includes(campo) ? 'border-2 border-blue-400' : 'border-2 border-slate-400';
    };

    return (
        <tr className={`${bgRow} hover:bg-slate-700/40 transition-colors`}>
            <td className="px-2 py-1 text-center font-mono text-green-300 border border-slate-700 whitespace-nowrap font-semibold sticky left-0 z-10 bg-slate-900 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.3)]">{reg.hora}</td>
            <td className="px-2 py-1 text-center text-slate-400 border border-slate-700 whitespace-nowrap text-[10px] sticky left-[50px] z-10 bg-slate-900 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.3)]">{reg.data_registro}</td>
            {campos.map(campo => (
                <td key={campo} className={`${getBorderClass(campo)} p-0 ${camposReadOnly.has(campo) ? 'bg-blue-900/30' : ''}`}>
                    {camposReadOnly.has(campo) ? (
                        <span className="block text-center text-blue-200 font-bold text-xs px-1 py-1">
                            {reg[campo] > 0 ? Number(reg[campo]).toFixed(2) : '—'}
                        </span>
                    ) : (
                        <NumInput 
                            value={reg[campo]} 
                            onChange={v => onUpdate(idx, campo, v)} 
                            disabled={bloqueado}
                        />
                    )}
                </td>
            ))}
            {['obs','obs2','obs3','obs4','obs5'].map((campo, oi) => {
                const statusKey = oi === 0 ? 'obs_status' : `obs_status_${oi + 1}`;
                const inicioKey = oi === 0 ? 'obs_inicio' : `obs_inicio_${oi + 1}`;
                const fimKey    = oi === 0 ? 'obs_fim'    : `obs_fim_${oi + 1}`;
                const temValor = !!(reg[campo] || '').trim();
                const status = reg[statusKey] || 'nao_resolvido';
                return (
                    <td key={campo} className="border border-slate-700 p-0 relative overflow-visible">
                        <div className="flex flex-col">
                            <DropdownEditavel value={reg[campo] || ''} onChange={v => onUpdate(idx, campo, v)} disabled={bloqueado} tipo="obs" />
                            {temValor && (
                                <>
                                    {/* Horários início/fim */}
                                    <div className="flex items-center gap-0.5 px-1 py-0.5 bg-slate-900/60 border-t border-slate-700">
                                        <span className="text-[8px] text-slate-500 shrink-0">▶</span>
                                        <select
                                            value={reg[inicioKey] || ''}
                                            onChange={e => !bloqueado && onUpdate(idx, inicioKey, e.target.value)}
                                            disabled={bloqueado}
                                            className="bg-slate-800 text-yellow-300 text-[9px] rounded border-0 focus:outline-none focus:ring-1 focus:ring-yellow-500 cursor-pointer"
                                            style={{ minHeight: 'unset', minWidth: 'unset', width: '48px', padding: '0 1px' }}
                                        >
                                            <option value="">--</option>
                                            {HORARIOS_OBS.map(h => <option key={h} value={h}>{h}</option>)}
                                        </select>
                                        <span className="text-[8px] text-slate-500 shrink-0">■</span>
                                        <select
                                            value={reg[fimKey] || ''}
                                            onChange={e => !bloqueado && onUpdate(idx, fimKey, e.target.value)}
                                            disabled={bloqueado}
                                            className="bg-slate-800 text-green-300 text-[9px] rounded border-0 focus:outline-none focus:ring-1 focus:ring-green-500 cursor-pointer"
                                            style={{ minHeight: 'unset', minWidth: 'unset', width: '48px', padding: '0 1px' }}
                                        >
                                            <option value="">--</option>
                                            {HORARIOS_OBS.map(h => <option key={h} value={h}>{h}</option>)}
                                        </select>
                                    </div>
                                    {/* Status resolvido */}
                                    <button
                                        onClick={() => !bloqueado && onUpdate(idx, statusKey, status === 'resolvido' ? 'nao_resolvido' : 'resolvido')}
                                        style={{ minHeight: 'unset', minWidth: 'unset' }}
                                        className={`w-full text-center text-[9px] font-bold px-1 py-0.5 leading-tight transition-colors ${
                                            status === 'resolvido'
                                                ? 'bg-green-800/80 text-green-300 hover:bg-green-700'
                                                : 'bg-red-900/70 text-red-300 hover:bg-red-800'
                                        } ${bloqueado ? 'cursor-default opacity-70' : 'cursor-pointer'}`}
                                    >
                                        {status === 'resolvido' ? '✅ Resolvido' : '🔴 N. Resolvido'}
                                    </button>
                                </>
                            )}
                        </div>
                    </td>
                );
            })}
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
            className="w-full bg-transparent text-white text-center text-xs px-0 py-1 focus:outline-none focus:bg-slate-700"
            style={{ minHeight: 'unset', minWidth: 'unset' }}
        />
    );
}

/* ====== ARQUIVO MORTO ====== */
function ArquivoMortoLaminacao({ folhas, folhaAtualId, isAdmin, onExcluir }) {
    const [tornoAberto, setTornoAberto] = useState(null);
    const [folhaSelecionada, setFolhaSelecionada] = useState(null);
    const [abaDetalhe, setAbaDetalhe] = useState('principal');
    const [confirmarExclusao, setConfirmarExclusao] = useState(null);
    const [modoEdicao, setModoEdicao] = useState(false);
    const [salvandoEdicao, setSalvandoEdicao] = useState(false);

    const excluirFolhaArquivo = async () => {
        if (!confirmarExclusao?.id) return;
        await base44.entities.FolhaQualidadeLaminacao.delete(confirmarExclusao.id);
        onExcluir(confirmarExclusao.id);
        setConfirmarExclusao(null);
        setFolhaSelecionada(null);
    };

    const salvarEdicaoArquivo = async () => {
        if (!folhaSelecionada?.id) return;
        setSalvandoEdicao(true);
        const registrosNorm = (folhaSelecionada.registros || []).map(r => normalizarRegistro(r));
        await base44.entities.FolhaQualidadeLaminacao.update(folhaSelecionada.id, {
            registros: registrosNorm,
            conferencia_laminas: folhaSelecionada.conferencia_laminas,
            nome_inspector: folhaSelecionada.nome_inspector,
            materiais_clientes: folhaSelecionada.materiais_clientes,
        });
        setSalvandoEdicao(false);
        setModoEdicao(false);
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

    // Agrupa folhas por torno
    const porTorno = TORNOS.reduce((acc, t) => {
        acc[t] = folhas.filter(f => f.torno === t).sort((a, b) => b.data.localeCompare(a.data));
        return acc;
    }, {});

    return (
        <div className="p-4">
            {/* Modal confirmar exclusão — sempre renderizado */}
            {confirmarExclusao && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
                    <div className="bg-slate-800 border border-slate-600 rounded-2xl p-6 max-w-sm w-full mx-4 shadow-2xl">
                        <div className="flex items-center gap-3 mb-3">
                            <Trash2 className="w-6 h-6 text-red-400" />
                            <h3 className="text-lg font-bold text-white">Excluir Folha?</h3>
                        </div>
                        <p className="text-slate-400 text-sm mb-1">
                            <span className="text-green-400 font-semibold">{confirmarExclusao.torno}</span> — {confirmarExclusao.turno === 'noite' ? '🌙 Turno Noite' : '☀️ Turno Dia'} · {format(new Date(confirmarExclusao.data + 'T12:00:00'), 'dd/MM/yyyy')}
                        </p>
                        <p className="text-slate-500 text-xs mb-5">Todos os dados desta folha serão excluídos permanentemente.</p>
                        <div className="flex gap-3">
                            <button onClick={() => setConfirmarExclusao(null)} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex-1 px-4 py-2.5 bg-slate-700 hover:bg-slate-600 rounded-xl text-sm font-semibold text-slate-300">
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
                        <button onClick={() => { setFolhaSelecionada(null); setModoEdicao(false); }} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-1 text-green-400 hover:text-green-300 text-sm">
                            ← Voltar
                        </button>
                        <div className="flex items-center gap-2">
                            {isAdmin && !modoEdicao && (
                                <button onClick={() => setModoEdicao(true)} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-700 hover:bg-blue-600 border border-blue-600 rounded-lg text-xs text-white font-semibold transition-colors">
                                    ✏️ Editar
                                </button>
                            )}
                            {isAdmin && modoEdicao && (
                                <button onClick={salvarEdicaoArquivo} disabled={salvandoEdicao} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-500 border border-green-500 rounded-lg text-xs text-white font-semibold transition-colors">
                                    {salvandoEdicao ? '...' : '💾 Salvar'}
                                </button>
                            )}
                            {isAdmin && modoEdicao && (
                                <button onClick={() => setModoEdicao(false)} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-600 hover:bg-slate-500 border border-slate-500 rounded-lg text-xs text-slate-200 transition-colors">
                                    Cancelar
                                </button>
                            )}
                            {isAdmin && (
                                <button onClick={() => setConfirmarExclusao(folhaSelecionada)} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-700 hover:bg-red-900 border border-slate-600 hover:border-red-700 rounded-lg text-xs text-red-400 hover:text-red-300 transition-colors">
                                    <Trash2 className="w-3.5 h-3.5" /> Excluir
                                </button>
                            )}
                        </div>
                    </div>

                    {!isAdmin || !modoEdicao ? (
                        <div className="mb-4 flex items-start gap-3 bg-yellow-900/30 border border-yellow-700/50 rounded-xl px-4 py-3">
                            <span className="text-xl">🔒</span>
                            <div>
                                <p className="text-yellow-300 text-sm font-semibold">Modo somente leitura</p>
                                <p className="text-yellow-200/70 text-xs mt-0.5">Para editar esta folha, solicite permissão a um administrador.</p>
                            </div>
                        </div>
                    ) : (
                        <div className="mb-4 flex items-start gap-3 bg-blue-900/30 border border-blue-700/50 rounded-xl px-4 py-3">
                            <span className="text-xl">✏️</span>
                            <div>
                                <p className="text-blue-300 text-sm font-semibold">Modo de edição (Admin)</p>
                                <p className="text-blue-200/70 text-xs mt-0.5">Você pode editar os dados desta folha. Clique em Salvar ao terminar.</p>
                            </div>
                        </div>
                    )}

                    <div className="flex items-center gap-2 mb-3 flex-wrap">
                        <span className="text-xs bg-green-800 text-green-300 px-2 py-0.5 rounded-full font-bold">{folhaSelecionada.torno}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${folhaSelecionada.turno === 'noite' ? 'bg-blue-900 text-blue-300' : 'bg-yellow-900 text-yellow-300'}`}>
                            {folhaSelecionada.turno === 'noite' ? '🌙 Noite' : '☀️ Dia'}
                        </span>
                        <span className="text-slate-400 text-xs">{format(new Date(folhaSelecionada.data + 'T12:00:00'), 'dd/MM/yyyy')}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${folhaSelecionada.status === 'finalizada' ? 'bg-red-900/60 text-red-300' : 'bg-green-900/60 text-green-300'}`}>
                            {folhaSelecionada.status === 'finalizada' ? 'Finalizada' : 'Em andamento'}
                        </span>
                    </div>

                    <div className="flex gap-2 mb-4">
                        {['principal', 'laminas'].map(a => (
                            <button key={a} onClick={() => setAbaDetalhe(a)} style={{ minHeight: 'unset', minWidth: 'unset' }}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${abaDetalhe === a ? 'bg-green-600' : 'bg-slate-700 hover:bg-slate-600'}`}>
                                {a === 'principal' ? 'Controle Principal' : 'Conf. Lâminas'}
                            </button>
                        ))}
                    </div>

                    {abaDetalhe === 'principal' ? (
                        <TabelaPrincipal folha={montarFolha(folhaSelecionada, folhaSelecionada.turno || 'dia')} onUpdateRegistro={modoEdicao ? updateRegistroArquivo : () => {}} onUpdateFolha={modoEdicao ? updateFolhaSelecionada : () => {}} bloqueado={!modoEdicao} />
                    ) : (
                        <TabConferenciaLaminas linhas={folhaSelecionada.conferencia_laminas || []} registros={folhaSelecionada.registros || []} onUpdate={modoEdicao ? (idx, campo, valor) => {
                            setFolhaSelecionada(prev => {
                                const novaConf = [...prev.conferencia_laminas];
                                novaConf[idx] = { ...novaConf[idx], [campo]: valor };
                                return { ...prev, conferencia_laminas: novaConf };
                            });
                        } : () => {}} onAddLinha={modoEdicao ? () => {
                            setFolhaSelecionada(prev => ({ ...prev, conferencia_laminas: [...(prev.conferencia_laminas || []), criarLinhaLamina()] }));
                        } : () => {}} bloqueado={!modoEdicao} />
                    )}
                </div>
            ) : (
                <>
                    <h2 className="text-lg font-bold text-green-400 mb-4">📁 Arquivo Morto — Laminação</h2>
                    {folhas.length === 0 ? (
                        <p className="text-slate-500 text-center py-12">Nenhuma folha registrada.</p>
                    ) : (
                        <div className="grid gap-3">
                            {TORNOS.map(torno => {
                                const lista = porTorno[torno];
                                if (lista.length === 0) return null;
                                const aberto = tornoAberto === torno;
                                return (
                                    <div key={torno} className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
                                        <button
                                            onClick={() => setTornoAberto(aberto ? null : torno)}
                                            style={{ minHeight: 'unset', minWidth: 'unset' }}
                                            className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-700 transition-colors"
                                        >
                                            <div className="flex items-center gap-3">
                                                <span className="text-sm font-bold text-white">{torno}</span>
                                                <span className="text-xs bg-slate-700 text-slate-300 px-2 py-0.5 rounded-full">{lista.length} folha{lista.length > 1 ? 's' : ''}</span>
                                            </div>
                                            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${aberto ? 'rotate-180' : ''}`} />
                                        </button>
                                        {aberto && (
                                            <div className="border-t border-slate-700 divide-y divide-slate-700/50">
                                                {lista.map(f => (
                                                    <button
                                                        key={f.id}
                                                        onClick={() => { setFolhaSelecionada(f); setAbaDetalhe('principal'); }}
                                                        style={{ minHeight: 'unset', minWidth: 'unset' }}
                                                        className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-700/60 transition-colors text-left"
                                                    >
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <span className="text-sm font-medium text-white">{format(new Date(f.data + 'T12:00:00'), 'dd/MM/yyyy')}</span>
                                                            <span className={`text-xs px-2 py-0.5 rounded-full ${f.turno === 'noite' ? 'bg-blue-900 text-blue-300' : 'bg-yellow-900 text-yellow-300'}`}>
                                                                {f.turno === 'noite' ? '🌙 Noite' : '☀️ Dia'}
                                                            </span>
                                                            {f.id === folhaAtualId && <span className="text-xs bg-green-700 text-green-200 px-2 py-0.5 rounded-full">Hoje</span>}
                                                            {f.nome_inspector && <span className="text-xs text-slate-400">{f.nome_inspector}</span>}
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <span className={`text-xs px-2 py-0.5 rounded-full ${f.status === 'finalizada' ? 'bg-red-900/60 text-red-300' : 'bg-green-900/60 text-green-300'}`}>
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