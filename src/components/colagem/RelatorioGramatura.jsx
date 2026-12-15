import React, { useEffect, useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAutosave } from '@/hooks/useAutosave';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Loader2, Lock, Save, Unlock, Sun, Moon } from 'lucide-react';
import CabecalhoGramatura from './CabecalhoGramatura';
import TabelaGramatura from './TabelaGramatura';
import { alvoPorBitola, ALVO_CDX, temCDX } from './alvoBitola';
import { sincronizarComposicoes } from '@/components/colagem/sincronizarComposicoes';
import TabelaComposicoes from './TabelaComposicoes';
import ObservacoesGramatura from './ObservacoesGramatura';
import { ajustarLinhasComposicao, composicoesVazias, normalizarBlocos } from './horariosGramatura';
import AssinaturaModal from '@/components/qualidade-acabamento/AssinaturaModal';
import { toast } from 'sonner';

function hojeLocal() {
    const agora = new Date();
    return new Date(agora.getTime() - agora.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function numero(valor) {
    if (valor === '' || valor === null || valor === undefined) return null;
    const n = Number(String(valor).replace(',', '.'));
    return Number.isFinite(n) ? n : null;
}

export default function RelatorioGramatura() {
    const [data, setData] = useState(hojeLocal());
    // null = turno ainda não escolhido: a folha só é criada/carregada depois da escolha
    const [turno, setTurno] = useState(null);
    const [responsavel, setResponsavel] = useState('');
    const [blocos, setBlocos] = useState([]);
    const [composicoes, setComposicoes] = useState(composicoesVazias);
    const [obs, setObs] = useState('');
    const [folhaId, setFolhaId] = useState(null);
    const [status, setStatus] = useState('em_andamento');
    const [carregando, setCarregando] = useState(true);
    const [salvando, setSalvando] = useState(false);
    const [alterado, setAlterado] = useState(false);
    const [salvoEm, setSalvoEm] = useState(null);
    const [mostrarAssinatura, setMostrarAssinatura] = useState(false);
    const finalizandoRef = useRef(false);
    useEffect(() => {
        if (!turno) return;
        let ativo = true;
        setCarregando(true);
        (async () => {
            // Só a folha em andamento aparece aqui: a finalizada fica no Arquivo Morto
            const lista = await base44.entities.FolhaGramatura.filter({ data, turno, status: 'em_andamento' });
            if (!ativo) return;
            const folha = Array.isArray(lista) ? lista[0] : lista?.items?.[0];
            if (folha) {
                setFolhaId(folha.id);
                setResponsavel(folha.responsavel || '');
                setStatus(folha.status || 'em_andamento');
                const blocosCarregados = normalizarBlocos(folha.blocos, turno);
                setBlocos(blocosCarregados);
                setComposicoes(sincronizarComposicoes(blocosCarregados, folha.composicoes || []));
                setObs(folha.obs || '');
            } else {
                setFolhaId(null);
                setResponsavel('');
                setStatus('em_andamento');
                setBlocos(normalizarBlocos(null, turno));
                setComposicoes(composicoesVazias());
                setObs('');
            }
            setAlterado(false);
            setCarregando(false);
        })();
        return () => {
            ativo = false;
        };
    }, [data, turno]);

    const bloqueada = status === 'finalizada';

    const onCampo = (campo, valor) => {
        if (campo === 'responsavel') setResponsavel(valor);
        if (campo === 'turno') setTurno(valor);
        setAlterado(true);
    };

    const onItem = (bi, ii, campo, valor) => {
        const proximosBlocos = blocos.map((bloco, b) =>
            b !== bi
                ? bloco
                : {
                      ...bloco,
                      itens: bloco.itens.map((item, i) => {
                          if (i !== ii) return item;
                          const atualizado = { ...item, [campo]: valor };
                          // Produto CDX → Alvo fixo, ignorando a bitola
                          if (temCDX(campo === 'produto' ? valor : item.produto)) {
                              return { ...atualizado, ...ALVO_CDX };
                          }
                          // Bitola preenchida → Alvo (mín. à máx.) pela faixa de espessura
                          if (campo === 'bitola') {
                              const alvo = alvoPorBitola(valor);
                              if (alvo) return { ...atualizado, ...alvo };
                          }
                          return atualizado;
                      }),
                  }
        );
        setBlocos(proximosBlocos);
        if (['produto', 'cliente', 'pedido'].includes(campo)) {
            setComposicoes((anteriores) => sincronizarComposicoes(proximosBlocos, anteriores));
        }
        setAlterado(true);
    };

    const onComposicao = (linha, campo, valor) => {
        setComposicoes((prev) =>
            ajustarLinhasComposicao(
                prev.map((atual, i) => (i !== linha ? atual : { ...atual, [campo]: valor }))
            )
        );
        setAlterado(true);
    };

    const onObs = (valor) => {
        setObs(valor);
        setAlterado(true);
    };

    const montarPayload = () => ({
        data,
        turno,
        responsavel,
        status: 'em_andamento',
        blocos: blocos.map((bloco) => ({
            hora: bloco.hora,
            itens: bloco.itens.map((item) => ({
                ...item,
                alvo: numero(item.alvo),
                alvo_min: numero(item.alvo_min),
                alvo_max: numero(item.alvo_max),
                gramatura_1: numero(item.gramatura_1),
                gramatura_2: numero(item.gramatura_2),
            })),
        })),
        composicoes,
        obs,
    });

    const salvar = async () => {
        if (salvando || finalizandoRef.current) return;
        setSalvando(true);
        try {
            const payload = montarPayload();
            if (folhaId) {
                // Nunca reescreve a situação da folha: um salvamento que chegue
                // atrasado não pode desfazer a finalização.
                const { status: _situacao, ...semSituacao } = payload;
                await base44.entities.FolhaGramatura.update(folhaId, semSituacao);
            } else {
                const nova = await base44.entities.FolhaGramatura.create(payload);
                setFolhaId(nova.id);
            }
            setAlterado(false);
            setSalvoEm(new Date());
        } finally {
            setSalvando(false);
        }
    };

    // Finaliza com a assinatura do responsável (como no Acabamento). Depois disso a
    // folha vai para o Arquivo Morto e a tela volta para uma folha nova em branco.
    const finalizarComAssinatura = async (assinaturaDataUrl) => {
        finalizandoRef.current = true;
        setAlterado(false);
        const usuarioLogado = JSON.parse(localStorage.getItem('usuarioLogado') || '{}');
        try {
            await base44.functions.invoke('finalizarFolhaGramatura', {
                folhaId,
                dados: montarPayload(),
                assinaturaDataUrl,
                loginUsuarioId: usuarioLogado?.id,
                sessaoToken: usuarioLogado?.sessao_token,
            });
        } finally {
            finalizandoRef.current = false;
        }
        // Volta para a tela inicial (escolha do turno) para começar a próxima folha
        setFolhaId(null);
        setResponsavel('');
        setStatus('em_andamento');
        setBlocos([]);
        setComposicoes(composicoesVazias());
        setObs('');
        setAlterado(false);
        setSalvoEm(null);
        setCarregando(false);
        setTurno(null);
        toast.success('Folha finalizada e enviada ao Arquivo Morto.');
    };

    // Salvamento automático: grava tudo o que foi lançado 3s após a última alteração
    useAutosave(() => salvar(false), alterado && !bloqueada, 3000);

    const reabrir = async () => {
        setSalvando(true);
        try {
            if (folhaId) await base44.entities.FolhaGramatura.update(folhaId, { status: 'em_andamento' });
            setStatus('em_andamento');
        } finally {
            setSalvando(false);
        }
    };

    if (!turno) {
        return (
            <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm w-full max-w-md p-6 space-y-5">
                    <div className="text-center space-y-1">
                        <h2 className="text-lg font-bold text-slate-900">Controle de Cola — Relatório Gramatura</h2>
                        <p className="text-xs text-slate-500">Escolha o turno para iniciar a folha</p>
                    </div>

                    <div className="flex items-center justify-center gap-2">
                        <span className="text-sm font-semibold text-slate-700">Data:</span>
                        <input
                            type="date"
                            value={data}
                            onChange={(e) => setData(e.target.value)}
                            className="h-9 rounded-md border border-slate-300 bg-white px-2 text-sm text-slate-700"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <button
                            type="button"
                            onClick={() => setTurno('dia')}
                            className="flex flex-col items-center gap-2 rounded-xl border-2 border-amber-300 bg-amber-50 px-4 py-6 font-bold text-amber-800 hover:bg-amber-100 transition-colors"
                        >
                            <Sun className="w-7 h-7" />
                            Dia
                        </button>
                        <button
                            type="button"
                            onClick={() => setTurno('noite')}
                            className="flex flex-col items-center gap-2 rounded-xl border-2 border-indigo-300 bg-indigo-50 px-4 py-6 font-bold text-indigo-800 hover:bg-indigo-100 transition-colors"
                        >
                            <Moon className="w-7 h-7" />
                            Noite
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-100 p-3 md:p-6">
            <div className="max-w-[1500px] mx-auto space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-slate-200 shadow-sm px-4 py-3">
                    <div>
                        <h2 className="text-lg font-bold text-slate-900">Controle de Cola — Relatório Gramatura</h2>
                        <p className="text-xs text-slate-500">Preenchimento diário por turno (RQ-07)</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <input
                            type="date"
                            value={data}
                            onChange={(e) => setData(e.target.value)}
                            className="h-9 rounded-md border border-slate-300 bg-white px-2 text-sm text-slate-700"
                        />

                        {bloqueada ? (
                            <Badge className="bg-red-100 text-red-700 border border-red-300 hover:bg-red-100">
                                <Lock className="w-3 h-3 mr-1" /> Finalizada
                            </Badge>
                        ) : (
                            <Badge className="bg-amber-100 text-amber-800 border border-amber-300 hover:bg-amber-100">
                                Em andamento
                            </Badge>
                        )}

                        <span className="text-xs text-slate-500 min-w-[110px]">
                            {salvando ? (
                                <span className="inline-flex items-center gap-1">
                                    <Loader2 className="w-3 h-3 animate-spin" /> Salvando...
                                </span>
                            ) : salvoEm ? (
                                <span className="inline-flex items-center gap-1 text-emerald-600">
                                    <CheckCircle2 className="w-3 h-3" /> Salvo{' '}
                                    {salvoEm.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                                </span>
                            ) : alterado ? (
                                'Alterações não salvas'
                            ) : (
                                ''
                            )}
                        </span>

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => salvar(false)}
                            disabled={salvando || bloqueada}
                        >
                            <Save className="w-4 h-4 mr-1" /> Salvar
                        </Button>

                        {bloqueada ? (
                            <Button variant="outline" size="sm" onClick={reabrir} disabled={salvando}>
                                <Unlock className="w-4 h-4 mr-1" /> Reabrir
                            </Button>
                        ) : (
                            <Button
                                size="sm"
                                className="bg-slate-900 hover:bg-slate-800 text-white"
                                onClick={() => setMostrarAssinatura(true)}
                                disabled={salvando}
                            >
                                <Lock className="w-4 h-4 mr-1" /> Finalizar
                            </Button>
                        )}
                    </div>
                </div>

                {carregando ? (
                    <div className="flex items-center justify-center py-24 text-slate-500 gap-2">
                        <Loader2 className="w-5 h-5 animate-spin" /> Carregando folha...
                    </div>
                ) : (
                    <div className="shadow-sm">
                        <CabecalhoGramatura
                            data={data}
                            responsavel={responsavel}
                            turno={turno}
                            onCampo={onCampo}
                            bloqueada={bloqueada}
                        />
                        <TabelaGramatura blocos={blocos} onItem={onItem} bloqueada={bloqueada} />
                        <div className="border-2 border-t-0 border-slate-800 bg-white">
                            <TabelaComposicoes
                                composicoes={composicoes}
                                onCelula={onComposicao}
                                bloqueada={bloqueada}
                            />
                            <ObservacoesGramatura
                                valor={obs}
                                onChange={(e) => onObs(e.target.value)}
                                bloqueada={bloqueada}
                            />
                        </div>
                    </div>
                )}
            </div>

            {mostrarAssinatura && (
                <AssinaturaModal
                    onConfirmar={(assinaturaDataUrl) => finalizarComAssinatura(assinaturaDataUrl)}
                    onCancelar={() => setMostrarAssinatura(false)}
                    onConcluido={() => setMostrarAssinatura(false)}
                    textoCarregando="Salvando assinatura e enviando a folha ao Arquivo Morto..."
                    textoSucesso="Folha Finalizada!"
                />
            )}
        </div>
    );
}