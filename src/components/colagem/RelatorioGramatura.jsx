import React, { useEffect, useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAutosave } from '@/hooks/useAutosave';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Loader2, Lock, Save, Unlock } from 'lucide-react';
import CabecalhoGramatura from './CabecalhoGramatura';
import TabelaGramatura from './TabelaGramatura';
import { alvoPorBitola, ALVO_CDX, temCDX } from './alvoBitola';
import { composicaoPorProduto } from './composicaoProduto';
import TabelaComposicoes from './TabelaComposicoes';
import { composicoesVazias, normalizarBlocos } from './horariosGramatura';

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
    const [turno, setTurno] = useState('dia');
    const [responsavel, setResponsavel] = useState('');
    const [blocos, setBlocos] = useState([]);
    const [composicoes, setComposicoes] = useState(composicoesVazias);
    const [folhaId, setFolhaId] = useState(null);
    const [status, setStatus] = useState('em_andamento');
    const [carregando, setCarregando] = useState(true);
    const [salvando, setSalvando] = useState(false);
    const [alterado, setAlterado] = useState(false);
    const [salvoEm, setSalvoEm] = useState(null);
    // Qual linha de composição (tabela de baixo) pertence a cada produto da tabela
    const linhaComposicaoPorItem = useRef({});

    useEffect(() => {
        let ativo = true;
        linhaComposicaoPorItem.current = {};
        setCarregando(true);
        (async () => {
            const lista = await base44.entities.FolhaGramatura.filter({ data, turno });
            if (!ativo) return;
            const folha = Array.isArray(lista) ? lista[0] : lista?.items?.[0];
            if (folha) {
                setFolhaId(folha.id);
                setResponsavel(folha.responsavel || '');
                setStatus(folha.status || 'em_andamento');
                setBlocos(normalizarBlocos(folha.blocos, turno));
                setComposicoes(
                    folha.composicoes?.length
                        ? folha.composicoes.map((linha) => ({ ...linha }))
                        : composicoesVazias()
                );
            } else {
                setFolhaId(null);
                setResponsavel('');
                setStatus('em_andamento');
                setBlocos(normalizarBlocos(null, turno));
                setComposicoes(composicoesVazias());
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

    // Preenche a tabela de baixo (Capa / Enchimento / Miolo / Camadas) com a
    // composição do produto digitado. Cada linha do produto guarda a sua linha
    // de composição: alterar o produto (ex.: 5cam → 7cam) atualiza a mesma
    // linha, sem criar outra.
    // Composição + Cliente/Pedido identificam a linha de baixo: mesmo par
    // reaproveita a linha, par diferente cria uma nova.
    const aplicarComposicao = (chave, dados, identidade) => {
        const chaveLinha = (linha) =>
            [linha.capa, linha.enchimento, linha.miolo, linha.camadas, linha.cliente_pedido].join('|');

        // Continua na mesma linha enquanto o valor for o mesmo ou apenas
        // estiver sendo digitado (ex.: 1 → 17 → 175 → 1755).
        const mesmoValor = (anterior, atual) => {
            const a = String(anterior ?? '').trim().toLowerCase().replace(/\s+/g, '');
            const n = String(atual ?? '').trim().toLowerCase().replace(/\s+/g, '');
            if (!a || !n) return true;
            return n.startsWith(a) || a.startsWith(n);
        };

        const registro = linhaComposicaoPorItem.current[chave];
        const continuamMesmaLinha = registro
            ? mesmoValor(registro.cliente, identidade.cliente)
                && mesmoValor(registro.pedido, identidade.pedido)
            : false;

        if (registro && composicoes[registro.linha] && continuamMesmaLinha) {
            setComposicoes((prev) =>
                prev.map((l, i) => (i === registro.linha ? { ...l, ...dados } : l))
            );
            linhaComposicaoPorItem.current[chave] = {
                ...registro,
                cliente: identidade.cliente || registro.cliente,
                pedido: identidade.pedido || registro.pedido,
            };
            setAlterado(true);
            return;
        }

        const alvo = chaveLinha(dados);
        const jaExiste = composicoes.findIndex((l) => chaveLinha(l) === alvo);
        if (jaExiste !== -1) {
            linhaComposicaoPorItem.current[chave] = { linha: jaExiste, ...identidade };
            return;
        }

        const vazia = composicoes.findIndex(
            (l) => !l.capa && !l.enchimento && !l.miolo && !l.camadas && !l.cliente_pedido
        );
        if (vazia === -1) return;

        linhaComposicaoPorItem.current[chave] = { linha: vazia, ...identidade };
        setComposicoes((prev) => prev.map((l, i) => (i === vazia ? { ...l, ...dados } : l)));
        setAlterado(true);
    };

    const onItem = (bi, ii, campo, valor) => {
        if (campo === 'produto' || campo === 'cliente' || campo === 'pedido') {
            const valores = { ...(blocos[bi]?.itens?.[ii] || {}), [campo]: valor };
            const composicao = composicaoPorProduto(valores.produto);
            if (composicao) {
                const clientePedido = [valores.cliente, valores.pedido]
                    .map((v) => String(v ?? '').trim())
                    .filter(Boolean)
                    .join(' ');
                aplicarComposicao(
                    `${bi}:${ii}`,
                    clientePedido ? { ...composicao, cliente_pedido: clientePedido } : composicao,
                    { cliente: valores.cliente, pedido: valores.pedido }
                );
            }
        }
        setBlocos((prev) =>
            prev.map((bloco, b) =>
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
            )
        );
        setAlterado(true);
    };

    const onComposicao = (linha, campo, valor) => {
        setComposicoes((prev) =>
            prev.map((atual, i) => (i !== linha ? atual : { ...atual, [campo]: valor }))
        );
        setAlterado(true);
    };

    const salvar = async (finalizar = false) => {
        if (salvando) return;
        setSalvando(true);
        try {
            const payload = {
                data,
                turno,
                responsavel,
                status: finalizar ? 'finalizada' : status,
                blocos: blocos.map((bloco) => ({
                    hora: bloco.hora,
                    itens: bloco.itens.map((item) => ({
                        ...item,
                        alvo: numero(item.alvo),
                        gramatura_1: numero(item.gramatura_1),
                        gramatura_2: numero(item.gramatura_2),
                    })),
                })),
                composicoes,
            };
            if (folhaId) {
                await base44.entities.FolhaGramatura.update(folhaId, payload);
            } else {
                const nova = await base44.entities.FolhaGramatura.create(payload);
                setFolhaId(nova.id);
            }
            if (finalizar) setStatus('finalizada');
            setAlterado(false);
            setSalvoEm(new Date());
        } finally {
            setSalvando(false);
        }
    };

    useAutosave(() => salvar(false), alterado && !bloqueada, 120000);

    const reabrir = async () => {
        setSalvando(true);
        try {
            if (folhaId) await base44.entities.FolhaGramatura.update(folhaId, { status: 'em_andamento' });
            setStatus('em_andamento');
        } finally {
            setSalvando(false);
        }
    };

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
                                onClick={() => salvar(true)}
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
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}