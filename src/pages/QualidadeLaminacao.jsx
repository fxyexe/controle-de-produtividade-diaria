import React, { useState, useEffect, useRef, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Plus, FileText, AlertCircle, CheckCircle2, Loader2, BarChart2 } from 'lucide-react';
import DashboardQualidade from '@/components/laminacao/DashboardQualidade.jsx';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import TabConferenciaLaminas from '@/components/laminacao/TabConferenciaLaminas';

const HORAS = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`);
const LAMINAS_COUNT = 20;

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

export default function QualidadeLaminacao() {
    const [folhaAtual, setFolhaAtual] = useState(null);
    const [folhas, setFolhas] = useState([]);
    const [loading, setLoading] = useState(true);
    const [salvando, setSalvando] = useState(false);
    const [salvoOk, setSalvoOk] = useState(false);
    const [aba, setAba] = useState('principal'); // 'principal' | 'laminas' | 'arquivo'
    const [showDashboard, setShowDashboard] = useState(false);
    const [user, setUser] = useState(null);
    const saveTimeout = useRef(null);

    useEffect(() => {
        const u = localStorage.getItem('usuarioLogado');
        if (u) setUser(JSON.parse(u));
    }, []);

    const carregarFolhas = useCallback(async () => {
        setLoading(true);
        try {
            const todas = await base44.entities.FolhaQualidadeLaminacao.list('-created_date', 100);
            setFolhas(todas);
            // Folha do dia atual
            const hoje = format(new Date(), 'yyyy-MM-dd');
            const folhaHoje = todas.find(f => f.data === hoje);
            if (folhaHoje) {
                // Garantir 24 registros
                const registros = HORAS.map(hora => {
                    const existente = (folhaHoje.registros || []).find(r => r.hora === hora);
                    return existente || criarRegistroVazio(hora);
                });
                const dataFormatada = format(new Date(), 'dd/MMM', { locale: ptBR });
                const conferencia = (folhaHoje.conferencia_laminas?.length > 0)
                    ? folhaHoje.conferencia_laminas
                    : HORAS.map(h => criarLinhaLamina(h, dataFormatada));
                setFolhaAtual({ ...folhaHoje, registros, conferencia_laminas: conferencia });
            } else {
                setFolhaAtual(null);
            }
        } catch (e) {
            console.error(e);
        }
        setLoading(false);
    }, []);

    useEffect(() => { carregarFolhas(); }, [carregarFolhas]);

    // Sem subscription automática para evitar recarregar enquanto usuário edita

    const abrirNovaFolha = async () => {
        const hoje = format(new Date(), 'yyyy-MM-dd');
        const registros = HORAS.map(h => criarRegistroVazio(h));
        const dataFormatada = format(new Date(), 'dd/MMM', { locale: ptBR });
        const conferencia = HORAS.map(h => criarLinhaLamina(h, dataFormatada));
        const nova = await base44.entities.FolhaQualidadeLaminacao.create({
            data: hoje,
            nome_inspector: '',
            cliente: '',
            status: 'em_andamento',
            registros,
            conferencia_laminas: conferencia
        });
        const novaCom = { ...nova, registros, conferencia_laminas: conferencia };
        setFolhaAtual(novaCom);
        setFolhas(prev => [novaCom, ...prev]);
    };

    const salvarAuto = useCallback(async (folhaAtualizada) => {
        if (!folhaAtualizada?.id) return;
        if (saveTimeout.current) clearTimeout(saveTimeout.current);
        saveTimeout.current = setTimeout(async () => {
            setSalvando(true);
            try {
                await base44.entities.FolhaQualidadeLaminacao.update(folhaAtualizada.id, {
                    nome_inspector: folhaAtualizada.nome_inspector,
                    cliente: folhaAtualizada.cliente,
                    registros: folhaAtualizada.registros,
                    conferencia_laminas: folhaAtualizada.conferencia_laminas,
                    status: folhaAtualizada.status
                });
                setSalvoOk(true);
                setTimeout(() => setSalvoOk(false), 2000);
            } catch (e) { console.error(e); }
            setSalvando(false);
        }, 800);
    }, []);

    const updateFolha = (changes) => {
        if (!folhaAtual) return;
        const isAdmin = user?.tipo === 'admin';
        if (!isAdmin && folhaAtual.status === 'finalizada') return;
        const nova = { ...folhaAtual, ...changes };
        setFolhaAtual(nova);
        salvarAuto(nova);
    };

    const updateRegistro = (horaIdx, campo, valor) => {
        if (!folhaAtual) return;
        const isAdmin = user?.tipo === 'admin';
        if (!isAdmin && folhaAtual.status === 'finalizada') return;
        const novosRegistros = [...folhaAtual.registros];
        const regAtualizado = { ...novosRegistros[horaIdx], [campo]: valor };

        // Recalcular larg_freq/min/max ao editar qualquer ponto de largura
        const largCampos = ['larg1_p1','larg1_p2','larg1_p3','larg1_p4','larg1_p5','larg1_p6','larg1_p7','larg1_p8',
                            'larg2_p1','larg2_p2','larg2_p3','larg2_p4','larg2_p5','larg2_p6','larg2_p7','larg2_p8'];
        if (largCampos.includes(campo)) {
            const vals = largCampos.map(k => parseFloat(regAtualizado[k]) || 0).filter(v => v > 0);
            if (vals.length > 0) {
                const contagem = {};
                vals.forEach(v => { contagem[v] = (contagem[v] || 0) + 1; });
                const freqVal = parseFloat(Object.entries(contagem).sort((a, b) => b[1] - a[1])[0][0]);
                regAtualizado.larg_freq = freqVal;
                regAtualizado.larg_minima = Math.min(...vals);
                regAtualizado.larg_maxima = Math.max(...vals);
            }
        }

        // Recalcular esp_freq/min/max ao editar qualquer ponto de cabeceira
        const cabCampos = ['cab1_p1','cab1_p2','cab1_p3','cab1_p4','cab1_p5','cab1_p6',
                           'cab2_p1','cab2_p2','cab2_p3','cab2_p4','cab2_p5','cab2_p6'];
        if (cabCampos.includes(campo)) {
            const vals = cabCampos.map(k => parseFloat(regAtualizado[k]) || 0).filter(v => v > 0);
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
        const linhaAtualizada = { ...novaConferencia[idx], [campo]: valor };
        novaConferencia[idx] = linhaAtualizada;

        // Recalcular esp_freq/esp_minima/esp_maxima no registro principal pelo mesmo índice
        const LAMINAS_KEYS = Array.from({ length: 20 }, (_, i) => `lamina_${String(i + 1).padStart(2, '0')}`);
        const laminaVals = LAMINAS_KEYS.map(k => parseFloat(linhaAtualizada[k]) || 0).filter(v => v > 0);

        let novosRegistros = [...folhaAtual.registros];
        if (idx < novosRegistros.length) {
            const regAtual = { ...novosRegistros[idx] };
            if (laminaVals.length > 0) {
                const contagem = {};
                laminaVals.forEach(v => { const k = v.toFixed(4); contagem[k] = (contagem[k] || 0) + 1; });
                const freqVal = parseFloat(Object.entries(contagem).sort((a, b) => b[1] - a[1])[0][0]);
                regAtual.esp_freq = freqVal;
                regAtual.esp_minima = Math.min(...laminaVals);
                regAtual.esp_maxima = Math.max(...laminaVals);
            } else {
                regAtual.esp_freq = 0;
                regAtual.esp_minima = 0;
                regAtual.esp_maxima = 0;
            }
            novosRegistros[idx] = regAtual;
        }

        updateFolha({ conferencia_laminas: novaConferencia, registros: novosRegistros });
    };

    const adicionarLinhaConferencia = () => {
        if (!folhaAtual) return;
        updateFolha({ conferencia_laminas: [...folhaAtual.conferencia_laminas, criarLinhaLamina()] });
    };

    const isAdmin = user?.tipo === 'admin';
    const bloqueado = folhaAtual?.status === 'finalizada' && !isAdmin;

    if (loading) return (
        <div className="flex items-center justify-center min-h-screen bg-slate-900">
            <Loader2 className="w-10 h-10 text-green-400 animate-spin" />
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-900 text-white" style={{ overflowX: 'auto' }}>
            {/* Header */}
            <div className="bg-slate-800 border-b border-slate-700 px-4 py-3 sticky top-0 z-20">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-3">
                        <div>
                            <h1 className="text-lg font-bold text-green-400">Qualidade — Laminação</h1>
                            <p className="text-xs text-slate-400">{folhaAtual ? `Folha: ${format(new Date(folhaAtual.data + 'T12:00:00'), 'dd/MM/yyyy')}` : 'Nenhuma folha aberta hoje'}</p>
                        </div>
                        {salvando && <Loader2 className="w-4 h-4 text-yellow-400 animate-spin" />}
                        {salvoOk && <CheckCircle2 className="w-4 h-4 text-green-400" />}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                        {!folhaAtual && isAdmin && (
                            <button onClick={abrirNovaFolha} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-1.5 px-3 py-2 bg-green-600 hover:bg-green-700 rounded-lg text-sm font-semibold">
                                <Plus className="w-4 h-4" /> Nova Folha Hoje
                            </button>
                        )}
                        {folhaAtual && isAdmin && folhaAtual.status === 'em_andamento' && (
                            <button onClick={() => updateFolha({ status: 'finalizada' })} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-1.5 px-3 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-sm font-semibold">
                                Finalizar
                            </button>
                        )}
                        {folhaAtual && isAdmin && folhaAtual.status === 'finalizada' && (
                            <button onClick={() => updateFolha({ status: 'em_andamento' })} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-1.5 px-3 py-2 bg-yellow-600 hover:bg-yellow-700 rounded-lg text-sm font-semibold">
                                Reabrir
                            </button>
                        )}
                        {folhaAtual && (
                            <button onClick={() => setShowDashboard(true)} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-1.5 px-3 py-2 bg-indigo-700 hover:bg-indigo-600 rounded-lg text-sm font-semibold">
                                <BarChart2 className="w-4 h-4" /> Dashboard
                            </button>
                        )}
                    </div>
                </div>

                {/* Abas */}
                <div className="flex gap-1 mt-3">
                    {[
                        { key: 'principal', label: 'Controle Principal' },
                        { key: 'laminas', label: 'Conf. Lâminas (RQ-04)' },
                        { key: 'arquivo', label: '📁 Arquivo Morto' },
                    ].map(a => (
                        <button key={a.key} onClick={() => setAba(a.key)}
                            style={{ minHeight: 'unset', minWidth: 'unset' }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${aba === a.key ? 'bg-green-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>
                            {a.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Dashboard Modal */}
            {showDashboard && folhaAtual && (
                <DashboardQualidade folha={folhaAtual} onClose={() => setShowDashboard(false)} />
            )}

            {/* Conteúdo */}
            {!folhaAtual && aba !== 'arquivo' ? (
                <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
                    <AlertCircle className="w-16 h-16 text-yellow-400" />
                    <p className="text-slate-300 text-lg font-medium">Nenhuma folha aberta para hoje</p>
                    {isAdmin ? (
                        <button onClick={abrirNovaFolha} style={{ minHeight: 'unset', minWidth: 'unset' }} className="flex items-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-700 rounded-xl text-base font-bold">
                            <Plus className="w-5 h-5" /> Abrir Folha de Hoje
                        </button>
                    ) : (
                        <p className="text-slate-500 text-sm">Aguarde o administrador abrir a folha do dia.</p>
                    )}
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
                <ArquivoMortoLaminacao folhas={folhas} folhaAtualId={folhaAtual?.id} isAdmin={isAdmin} onRecarregar={carregarFolhas} />
            ) : null}
        </div>
    );
}

/* ====== TABELA PRINCIPAL ====== */
function TabelaPrincipal({ folha, onUpdateRegistro, onUpdateFolha, bloqueado }) {
    return (
        <div className="p-3">
            {/* Cabeçalho da folha */}
            <div className="bg-slate-800 rounded-xl p-3 mb-4 flex flex-wrap gap-3 items-end">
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

            {/* Tabela de registros por hora */}
            <div style={{ overflowX: 'scroll', overflowY: 'visible', width: '100%', maxWidth: '100%' }} className="rounded-xl">
                <table className="w-full text-xs border-collapse" style={{ minWidth: '2520px', tableLayout: 'fixed' }}>
                    <colgroup>
                        {/* HORA, DATA */}
                        <col style={{ width: '50px' }} /><col style={{ width: '50px' }} />
                        {/* COLAGEM x3 */}
                        <col style={{ width: '50px' }} /><col style={{ width: '50px' }} /><col style={{ width: '50px' }} />
                        {/* COMP x2 */}
                        <col style={{ width: '50px' }} /><col style={{ width: '50px' }} />
                        {/* Dimensões x3 */}
                        <col style={{ width: '50px' }} /><col style={{ width: '50px' }} /><col style={{ width: '50px' }} />
                        {/* ESQUADRO x2 */}
                        <col style={{ width: '50px' }} /><col style={{ width: '50px' }} />
                        {/* TEMP x2 */}
                        <col style={{ width: '50px' }} /><col style={{ width: '50px' }} />
                        {/* Cab1 x6 */}
                        {[...Array(6)].map((_, i) => <col key={`cc1${i}`} style={{ width: '50px' }} />)}
                        {/* Cab2 x6 */}
                        {[...Array(6)].map((_, i) => <col key={`cc2${i}`} style={{ width: '50px' }} />)}
                        {/* Larg1 x8 */}
                        {[...Array(8)].map((_, i) => <col key={`cl1${i}`} style={{ width: '50px' }} />)}
                        {/* Larg2 x8 */}
                        {[...Array(8)].map((_, i) => <col key={`cl2${i}`} style={{ width: '50px' }} />)}
                        {/* OBS x5, RESP */}
                        <col style={{ width: '80px' }} /><col style={{ width: '80px' }} /><col style={{ width: '80px' }} /><col style={{ width: '80px' }} /><col style={{ width: '80px' }} /><col style={{ width: '80px' }} />
                    </colgroup>
                    <thead>
                        {/* Linha 1: título geral */}
                        <tr className="bg-slate-900 text-white text-center text-[10px] font-bold">
                            <th colSpan={12} className="border border-slate-600"></th>
                            <th colSpan={36} className="px-2 py-1 border border-slate-600 text-yellow-200 bg-yellow-900/30">CONTROLE DE QUALIDADE LAMINAÇÃO</th>
                        </tr>
                        {/* Linha 2: agrupamentos principais */}
                        <tr className="bg-slate-700">
                            <th className="px-1 py-2 text-center text-slate-300 border border-slate-600 whitespace-nowrap">HORA</th>
                            <th className="px-1 py-2 text-center text-slate-300 border border-slate-600 whitespace-nowrap">DATA</th>
                            {/* Espessura (COLAGEM) */}
                            <th colSpan={3} className="px-2 py-1 text-center bg-blue-900/60 border border-slate-600 text-blue-200 font-bold whitespace-nowrap">COLAGEM</th>
                            {/* Comp */}
                            <th colSpan={2} className="px-1 py-2 text-center text-slate-300 border border-slate-600 whitespace-nowrap">COMP</th>
                            {/* Largura */}
                            <th colSpan={3} className="px-2 py-1 text-center bg-green-900/50 border border-slate-600 text-green-200 font-bold whitespace-nowrap">Dimensões:</th>
                            {/* Esquadro */}
                            <th colSpan={2} className="px-1 py-2 text-center text-slate-300 border border-slate-600 whitespace-nowrap">ESQUADRO</th>
                            {/* Temp */}
                            <th colSpan={2} className="px-2 py-1 text-center bg-orange-900/40 border border-slate-600 text-orange-300 leading-tight">TEMPERATURA</th>
                            {/* Cabeceira 1 */}
                            <th colSpan={6} className="px-2 py-1 text-center bg-green-900/40 border border-slate-600 text-green-300 leading-tight">(1ª) ESPESSURA DE 6 PONTOS NA CABECEIRA DA LÂMINA</th>
                            {/* Cabeceira 2 */}
                            <th colSpan={6} className="px-2 py-1 text-center bg-teal-900/40 border border-slate-600 text-teal-300 leading-tight">(2ª) ESPESSURA DE 6 PONTOS NA CABECEIRA DA LÂMINA</th>
                            {/* Largura 1 */}
                            <th colSpan={8} className="px-2 py-1 text-center bg-yellow-900/40 border border-slate-600 text-yellow-300 leading-tight">(1ª) 8 PONTOS NA LARGURA DA LÂMINA</th>
                            {/* Largura 2 */}
                            <th colSpan={8} className="px-2 py-1 text-center bg-pink-900/40 border border-slate-600 text-pink-300 leading-tight">(2ª) 8 PONTOS NA LARGURA DA LÂMINA</th>
                            <th colSpan={5} className="px-1 py-2 text-center text-slate-300 border border-slate-600">OBS</th>
                            <th className="px-1 py-2 text-center text-slate-300 border border-slate-600 whitespace-nowrap">RESPONSÁVEL</th>
                        </tr>
                        {/* Linha 3: sub-cabeçalhos — total 44 colunas */}
                        <tr className="bg-slate-700/60 text-[10px]">
                            {/* HORA */}
                            <th className="border border-slate-600"></th>
                            {/* DATA */}
                            <th className="border border-slate-600"></th>
                            {/* COLAGEM: 3 cols */}
                            <th className="px-1 py-1 border border-slate-600 text-blue-200">ESP. FREQ.</th>
                            <th className="px-1 py-1 border border-slate-600 text-blue-200">ESP. MÍN.</th>
                            <th className="px-1 py-1 border border-slate-600 text-blue-200">ESP. MÁX.</th>
                            {/* COMP: 2 cols */}
                            <th className="px-1 py-1 border border-slate-600 text-slate-300"></th>
                            <th className="px-1 py-1 border border-slate-600 text-slate-300"></th>
                            {/* Dimensões: 3 cols */}
                            <th className="px-1 py-1 border border-slate-600 text-green-200">LARG FREQ.</th>
                            <th className="px-1 py-1 border border-slate-600 text-green-200">LARG MÍN.</th>
                            <th className="px-1 py-1 border border-slate-600 text-green-200">LARG MÁX.</th>
                            {/* ESQUADRO: 2 cols */}
                            <th className="border border-slate-600"></th>
                            <th className="border border-slate-600"></th>
                            {/* TEMPERATURA: 2 cols */}
                            <th className="px-1 py-1 border border-slate-600 text-orange-200">MÍN</th>
                            <th className="px-1 py-1 border border-slate-600 text-orange-200">MÁX</th>
                            {/* Cabeceira 1: 6 cols */}
                            {[...Array(6)].map((_, i) => <th key={`c1${i}`} className="px-1 py-1 border border-slate-600 text-green-200">P{i+1}</th>)}
                            {/* Cabeceira 2: 6 cols */}
                            {[...Array(6)].map((_, i) => <th key={`c2${i}`} className="px-1 py-1 border border-slate-600 text-teal-200">P{i+1}</th>)}
                            {/* Largura 1: 8 cols */}
                            {[...Array(8)].map((_, i) => <th key={`l1${i}`} className="px-1 py-1 border border-slate-600 text-yellow-200">P{i+1}</th>)}
                            {/* Largura 2: 8 cols */}
                            {[...Array(8)].map((_, i) => <th key={`l2${i}`} className="px-1 py-1 border border-slate-600 text-pink-200">P{i+1}</th>)}
                            {/* OBS x5 */}
                            {[1,2,3,4,5].map(n => <th key={`obs${n}`} className="border border-slate-600 text-slate-400 text-[10px] px-1">OBS {n}</th>)}
                            {/* RESPONSÁVEL */}
                            <th className="border border-slate-600"></th>
                        </tr>
                    </thead>
                    <tbody>
                        {folha.registros.map((reg, idx) => (
                            <LinhaRegistro key={reg.hora} reg={reg} idx={idx} onUpdate={onUpdateRegistro} bloqueado={bloqueado} />
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function LinhaRegistro({ reg, idx, onUpdate, bloqueado }) {
    // Ordem das colunas: COLAGEM (esp_freq/min/max), COMP, Dimensões (larg_freq/min/max), ESQUADRO, TEMPERATURA (min/max),
    // 6 pts cabeceira 1, 6 pts cabeceira 2, 8 pts largura 1, 8 pts largura 2
    const campos = [
        'esp_freq', 'esp_minima', 'esp_maxima',
        'comp', 'comp2',
        'larg_freq', 'larg_minima', 'larg_maxima',
        'esquadro', 'esquadro2', 'temp_minima', 'temp_maxima',
        'cab1_p1','cab1_p2','cab1_p3','cab1_p4','cab1_p5','cab1_p6',
        'cab2_p1','cab2_p2','cab2_p3','cab2_p4','cab2_p5','cab2_p6',
        'larg1_p1','larg1_p2','larg1_p3','larg1_p4','larg1_p5','larg1_p6','larg1_p7','larg1_p8',
        'larg2_p1','larg2_p2','larg2_p3','larg2_p4','larg2_p5','larg2_p6','larg2_p7','larg2_p8',
    ];

    const camposReadOnly = new Set(['esp_freq', 'esp_minima', 'esp_maxima']);
    const bgRow = idx % 2 === 0 ? 'bg-slate-800' : 'bg-slate-800/50';

    return (
        <tr className={`${bgRow} hover:bg-slate-700/40 transition-colors`}>
            <td className="px-2 py-1 text-center font-mono text-green-300 border border-slate-700 whitespace-nowrap font-semibold">{reg.hora}</td>
            <td className="px-2 py-1 text-center text-slate-400 border border-slate-700 whitespace-nowrap text-[10px]">{reg.data_registro}</td>
            {campos.map(campo => (
                <td key={campo} className={`border border-slate-700 p-0 ${camposReadOnly.has(campo) ? 'bg-blue-900/30' : ''}`}>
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
            {['obs','obs2','obs3','obs4','obs5'].map(campo => (
                <td key={campo} className="border border-slate-700 p-0">
                    <input
                        type="text"
                        value={reg[campo] || ''}
                        onChange={e => onUpdate(idx, campo, e.target.value)}
                        disabled={bloqueado}
                        className="w-full bg-transparent text-white text-xs px-1 py-1 focus:outline-none focus:bg-slate-700"
                        style={{ minHeight: 'unset', minWidth: 'unset' }}
                    />
                </td>
            ))}
                    <td className="border border-slate-700 p-0">
                    <input
                    type="text"
                    value={reg.responsavel || ''}
                    onChange={e => onUpdate(idx, 'responsavel', e.target.value)}
                    disabled={bloqueado}
                    className="w-full bg-transparent text-white text-xs px-1 py-1 focus:outline-none focus:bg-slate-700"
                />
            </td>
        </tr>
    );
}

function NumInput({ value, onChange, disabled }) {
    const [local, setLocal] = useState(value ?? 0);
    const [focused, setFocused] = useState(false);
    useEffect(() => { if (!focused) setLocal(value ?? 0); }, [value, focused]);
    return (
        <input
            type="number"
            step="0.01"
            value={focused && local === 0 ? '' : local}
            onChange={e => setLocal(e.target.value === '' ? 0 : parseFloat(e.target.value) || 0)}
            onFocus={e => { setFocused(true); e.target.select(); }}
            onBlur={e => { setFocused(false); const v = parseFloat(e.target.value) || 0; setLocal(v); onChange(v); }}
            disabled={disabled}
            className="w-full bg-transparent text-white text-center text-xs px-0 py-1 focus:outline-none focus:bg-slate-700"
            style={{ minHeight: 'unset', minWidth: 'unset' }}
        />
    );
}

/* ====== ARQUIVO MORTO ====== */
function ArquivoMortoLaminacao({ folhas, folhaAtualId, isAdmin, onRecarregar }) {
    const [folhaSelecionada, setFolhaSelecionada] = useState(null);
    const [abaDetalhe, setAbaDetalhe] = useState('principal');

    if (folhaSelecionada) {
        return (
            <div className="p-3">
                <button onClick={() => setFolhaSelecionada(null)} className="mb-3 flex items-center gap-1 text-green-400 hover:text-green-300 text-sm">
                    ← Voltar ao arquivo
                </button>
                <div className="flex gap-2 mb-4">
                    {['principal', 'laminas'].map(a => (
                        <button key={a} onClick={() => setAbaDetalhe(a)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${abaDetalhe === a ? 'bg-green-600' : 'bg-slate-700 hover:bg-slate-600'}`}>
                            {a === 'principal' ? 'Controle Principal' : 'Conf. Lâminas'}
                        </button>
                    ))}
                </div>
                <div className="text-slate-400 text-xs mb-2">
                    Folha de {format(new Date(folhaSelecionada.data + 'T12:00:00'), 'dd/MM/yyyy')} — 
                    <span className={`ml-1 font-semibold ${folhaSelecionada.status === 'finalizada' ? 'text-red-400' : 'text-green-400'}`}>
                        {folhaSelecionada.status === 'finalizada' ? 'Finalizada' : 'Em andamento'}
                    </span>
                </div>
                {abaDetalhe === 'principal' ? (
                    <TabelaPrincipal folha={folhaSelecionada} onUpdateRegistro={() => {}} onUpdateFolha={() => {}} bloqueado={true} />
                ) : (
                    <TabConferenciaLaminas linhas={folhaSelecionada.conferencia_laminas || []} registros={folhaSelecionada.registros || []} onUpdate={() => {}} onAddLinha={() => {}} bloqueado={true} />
                )}
            </div>
        );
    }

    return (
        <div className="p-4">
            <h2 className="text-lg font-bold text-green-400 mb-4">📁 Arquivo Morto — Laminação</h2>
            {folhas.length === 0 ? (
                <p className="text-slate-500 text-center py-12">Nenhuma folha registrada.</p>
            ) : (
                <div className="grid gap-3">
                    {folhas.map(f => (
                        <div key={f.id} onClick={() => setFolhaSelecionada(f)}
                            className={`bg-slate-800 hover:bg-slate-700 rounded-xl p-4 cursor-pointer border transition-colors ${f.id === folhaAtualId ? 'border-green-500' : 'border-slate-700'}`}>
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="font-semibold text-white">{format(new Date(f.data + 'T12:00:00'), 'dd/MM/yyyy')}</p>
                                    {f.nome_inspector && <p className="text-xs text-slate-400">Inspetor: {f.nome_inspector}</p>}
                                    {f.cliente && <p className="text-xs text-slate-400">Cliente: {f.cliente}</p>}
                                </div>
                                <div className="flex items-center gap-2">
                                    {f.id === folhaAtualId && <span className="text-xs bg-green-600 px-2 py-0.5 rounded-full">Hoje</span>}
                                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${f.status === 'finalizada' ? 'bg-red-900/60 text-red-300' : 'bg-green-900/60 text-green-300'}`}>
                                        {f.status === 'finalizada' ? 'Finalizada' : 'Em andamento'}
                                    </span>
                                    <FileText className="w-4 h-4 text-slate-400" />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}