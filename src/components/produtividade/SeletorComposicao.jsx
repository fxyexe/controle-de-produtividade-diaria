import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Check, Layers } from 'lucide-react';
import { COMPOSICOES_EXPORTACAO, getTipoLamina } from './ComposicoesCompensado';

const TIPO_LABEL = { CAPA: 'CAPA', M_COLA: 'M.COLA', M_SECO: 'M.SECO' };
const TIPO_BG = { CAPA: '#22c55e', M_COLA: '#3b82f6', M_SECO: '#ef4444' };

// Visualização vertical estilo imagem (coluna de lâminas coloridas com mm)
function PilhaLaminas({ composicao, altura = 160 }) {
    if (!composicao || !composicao.laminas) return null;
    const total = composicao.laminas.reduce((a, b) => a + b, 0);
    return (
        <div className="flex flex-col items-stretch" style={{ height: altura, width: 90 }}>
            {/* Label espessura */}
            <div className="text-center text-[11px] font-bold text-slate-700 mb-0.5">{composicao.espessura}mm</div>
            <div className="flex-1 flex flex-col rounded overflow-hidden border border-slate-300 shadow-sm">
                {composicao.laminas.map((lamina, idx) => {
                    const tipo = getTipoLamina(idx, composicao.laminas.length);
                    const pct = (lamina / total) * 100;
                    return (
                        <div
                            key={idx}
                            className="flex items-center justify-between px-2 font-bold text-white text-[10px]"
                            style={{ backgroundColor: TIPO_BG[tipo], flexBasis: `${pct}%`, minHeight: 16 }}
                        >
                            <span>{TIPO_LABEL[tipo]}</span>
                            <span>{lamina}</span>
                        </div>
                    );
                })}
            </div>
            {/* Total */}
            <div className="text-center text-[10px] text-slate-500 font-semibold mt-0.5 bg-slate-100 rounded">
                {total.toFixed(1)}mm
            </div>
        </div>
    );
}

// Pilha para composição em branco
function PilhaEmBranco({ camadas, espessura, altura = 160 }) {
    const numCamadas = camadas || 3;
    const fakeAltura = 100 / numCamadas;
    return (
        <div className="flex flex-col items-stretch" style={{ height: altura, width: 90 }}>
            <div className="text-center text-[11px] font-bold text-slate-700 mb-0.5">{espessura ? `${espessura}mm` : '?mm'}</div>
            <div className="flex-1 flex flex-col rounded overflow-hidden border-2 border-dashed border-slate-300">
                {Array.from({ length: numCamadas }).map((_, idx) => {
                    const tipo = getTipoLamina(idx, numCamadas);
                    return (
                        <div
                            key={idx}
                            className="flex items-center justify-between px-2 font-bold text-white text-[10px] opacity-30"
                            style={{ backgroundColor: TIPO_BG[tipo], flexBasis: `${fakeAltura}%`, minHeight: 16 }}
                        >
                            <span>{TIPO_LABEL[tipo]}</span>
                            <span>?</span>
                        </div>
                    );
                })}
            </div>
            <div className="text-center text-[10px] text-slate-400 font-semibold mt-0.5 bg-slate-100 rounded">
                Em branco
            </div>
        </div>
    );
}

// Legenda de cores
function Legenda() {
    return (
        <div className="flex gap-3 items-center">
            {Object.entries(TIPO_BG).map(([tipo, cor]) => (
                <div key={tipo} className="flex items-center gap-1">
                    <div className="w-4 h-4 rounded" style={{ backgroundColor: cor }} />
                    <span className="text-xs text-slate-600 font-semibold">{TIPO_LABEL[tipo]}</span>
                </div>
            ))}
        </div>
    );
}

// Modal principal
function ModalComposicao({ composicaoId, composicaoEmBranco, onSelect, onSelectEmBranco, onClose, espessura, camadas }) {
    const [tab, setTab] = useState('lista'); // 'lista' | 'embranco'

    const composicoesFiltradas = COMPOSICOES_EXPORTACAO.filter(c => {
        const matchEsp = espessura ? c.espessura === espessura : true;
        const matchCam = camadas ? c.camadas === Number(camadas) : true;
        return matchEsp && matchCam;
    });

    const composicoesTodas = espessura ? COMPOSICOES_EXPORTACAO.filter(c => c.espessura === espessura) : COMPOSICOES_EXPORTACAO;
    const usarFiltradas = composicoesFiltradas.length > 0;
    const composicoesExibidas = usarFiltradas ? composicoesFiltradas : composicoesTodas;

    const gruposCamadas = [3, 5, 7, 9, 11, 13].filter(n => composicoesExibidas.some(c => c.camadas === n));

    return createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 rounded-t-2xl">
                    <div>
                        <h2 className="text-lg font-bold text-slate-800">🧱 Composição de Lâminas</h2>
                        <div className="flex items-center gap-3 mt-1">
                            <Legenda />
                            {(espessura || camadas) && (
                                <span className="text-xs text-slate-500 bg-slate-200 rounded px-2 py-0.5">
                                    Filtro: {espessura ? `${espessura}mm` : ''}{espessura && camadas ? ' · ' : ''}{camadas ? `${camadas}C` : ''}
                                </span>
                            )}
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-200 transition-colors">
                        <X className="w-5 h-5 text-slate-500" />
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-slate-200 bg-white">
                    <button
                        onClick={() => setTab('lista')}
                        className={`px-5 py-2.5 text-sm font-semibold transition-colors border-b-2 ${tab === 'lista' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                    >
                        Composições ({composicoesExibidas.length})
                    </button>
                    <button
                        onClick={() => setTab('embranco')}
                        className={`px-5 py-2.5 text-sm font-semibold transition-colors border-b-2 ${tab === 'embranco' ? 'border-orange-500 text-orange-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                    >
                        ✏️ Em Branco {composicaoEmBranco ? '(configurado)' : ''}
                    </button>
                </div>

                {/* Conteúdo */}
                <div className="flex-1 overflow-y-auto p-6">
                    {tab === 'lista' && (
                        <div>
                            {!usarFiltradas && composicoesFiltradas.length === 0 && camadas && (
                                <div className="mb-4 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2 text-xs text-amber-700">
                                    Nenhuma composição para {espessura}mm + {camadas}C. Exibindo todas para {espessura}mm.
                                </div>
                            )}
                            {gruposCamadas.map(numCam => {
                                const grupo = composicoesExibidas.filter(c => c.camadas === numCam);
                                if (grupo.length === 0) return null;
                                return (
                                    <div key={numCam} className="mb-8">
                                        <div className="flex items-center gap-2 mb-4">
                                            <Layers className="w-4 h-4 text-slate-400" />
                                            <span className="text-sm font-bold text-slate-600 uppercase tracking-wide">{numCam} Camadas</span>
                                            <div className="flex-1 h-px bg-slate-200" />
                                        </div>
                                        <div className="flex flex-wrap gap-4">
                                            {grupo.map(comp => {
                                                const selecionado = composicaoId === comp.id;
                                                return (
                                                    <button
                                                        key={comp.id}
                                                        onClick={() => { onSelect(comp.id); onClose(); }}
                                                        className={`relative flex flex-col items-center p-3 rounded-xl border-2 transition-all hover:shadow-md ${selecionado ? 'border-blue-500 bg-blue-50 shadow-md' : 'border-slate-200 bg-white hover:border-blue-300'}`}
                                                    >
                                                        {selecionado && (
                                                            <div className="absolute -top-2 -right-2 bg-blue-600 rounded-full p-0.5">
                                                                <Check className="w-3 h-3 text-white" />
                                                            </div>
                                                        )}
                                                        <PilhaLaminas composicao={comp} altura={comp.camadas * 22 + 40} />
                                                        <div className="mt-2 text-center">
                                                            <p className="text-xs font-bold text-slate-700">{comp.label}</p>
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}

                            {composicoesExibidas.length === 0 && (
                                <div className="text-center py-12 text-slate-400">
                                    <p>Nenhuma composição cadastrada para este filtro.</p>
                                </div>
                            )}
                        </div>
                    )}

                    {tab === 'embranco' && (
                        <EmBrancoEditor
                            composicaoEmBranco={composicaoEmBranco}
                            espessura={espessura}
                            camadas={camadas}
                            onSalvar={(dados) => { onSelectEmBranco(dados); onClose(); }}
                            onLimpar={() => { onSelectEmBranco(null); onClose(); }}
                        />
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-3 border-t border-slate-200 flex justify-between items-center bg-slate-50 rounded-b-2xl">
                    <button
                        onClick={() => { onSelect(null); onSelectEmBranco(null); onClose(); }}
                        className="text-xs text-slate-400 hover:text-red-500 transition-colors"
                    >
                        Limpar seleção
                    </button>
                    <button onClick={onClose} className="px-4 py-2 text-sm bg-slate-200 hover:bg-slate-300 rounded-lg font-medium transition-colors">
                        Fechar
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}

// Editor de composição em branco
function EmBrancoEditor({ composicaoEmBranco, espessura, camadas, onSalvar, onLimpar }) {
    const numCamadasDefault = camadas || (composicaoEmBranco?.laminas?.length) || 3;
    const [numCamadas, setNumCamadas] = useState(numCamadasDefault);
    const [laminas, setLaminas] = useState(() => {
        if (composicaoEmBranco?.laminas) return composicaoEmBranco.laminas.map(l => ({ ...l }));
        return Array.from({ length: numCamadasDefault }, (_, i) => ({
            tipo: getTipoLamina(i, numCamadasDefault),
            mm: ''
        }));
    });

    const reconstruirCamadas = (n) => {
        setNumCamadas(n);
        setLaminas(Array.from({ length: n }, (_, i) => ({
            tipo: getTipoLamina(i, n),
            mm: laminas[i]?.mm || ''
        })));
    };

    const atualizarMm = (idx, val) => {
        const novo = [...laminas];
        novo[idx] = { ...novo[idx], mm: val };
        setLaminas(novo);
    };

    const total = laminas.reduce((acc, l) => acc + (parseFloat(l.mm) || 0), 0);

    const handleSalvar = () => {
        onSalvar({ laminas: laminas.map(l => ({ tipo: l.tipo, mm: parseFloat(l.mm) || 0 })), espessura, numCamadas });
    };

    return (
        <div className="max-w-lg mx-auto">
            <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 mb-6">
                <p className="text-sm font-semibold text-orange-700">✏️ Composição Em Branco</p>
                <p className="text-xs text-orange-600 mt-1">Use quando o estoque não permite a composição padrão. Informe as espessuras reais de cada lâmina.</p>
            </div>

            <div className="mb-4">
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wide">Nº de Camadas</label>
                <div className="flex gap-2 mt-2">
                    {[3, 5, 7, 9, 11, 13].map(n => (
                        <button
                            key={n}
                            onClick={() => reconstruirCamadas(n)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border-2 transition-colors ${numCamadas === n ? 'bg-orange-500 text-white border-orange-500' : 'border-slate-300 text-slate-600 hover:border-orange-400'}`}
                        >
                            {n}C
                        </button>
                    ))}
                </div>
            </div>

            <div className="flex gap-6 items-start">
                {/* Tabela de entrada */}
                <div className="flex-1 space-y-2">
                    {laminas.map((l, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                            <div
                                className="w-16 h-8 rounded flex items-center justify-center text-[10px] font-bold text-white shrink-0"
                                style={{ backgroundColor: TIPO_BG[l.tipo] }}
                            >
                                {TIPO_LABEL[l.tipo]}
                            </div>
                            <input
                                type="number"
                                step="0.1"
                                value={l.mm}
                                onChange={(e) => atualizarMm(idx, e.target.value)}
                                placeholder="mm"
                                className="flex-1 h-8 border border-slate-300 rounded-lg px-2 text-sm text-center focus:outline-none focus:ring-2 focus:ring-orange-400"
                            />
                            <span className="text-xs text-slate-400 w-5">mm</span>
                        </div>
                    ))}
                    <div className="mt-3 flex items-center justify-between bg-slate-100 rounded-lg px-3 py-2">
                        <span className="text-xs font-bold text-slate-600">Total estimado</span>
                        <span className="text-sm font-bold text-slate-800">{total.toFixed(1)} mm</span>
                    </div>
                </div>

                {/* Preview visual */}
                <div className="shrink-0">
                    <p className="text-[10px] font-bold text-slate-500 uppercase mb-2 text-center">Preview</p>
                    <PilhaLaminasCustom laminas={laminas} espessura={espessura} />
                </div>
            </div>

            <div className="mt-6 flex gap-3 justify-end">
                {composicaoEmBranco && (
                    <button onClick={onLimpar} className="px-4 py-2 text-sm text-red-500 hover:text-red-700 border border-red-200 rounded-lg transition-colors">
                        Remover
                    </button>
                )}
                <button
                    onClick={handleSalvar}
                    className="px-5 py-2 text-sm bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-semibold transition-colors"
                >
                    Salvar composição em branco
                </button>
            </div>
        </div>
    );
}

function PilhaLaminasCustom({ laminas, espessura, altura = 200 }) {
    const total = laminas.reduce((acc, l) => acc + (parseFloat(l.mm) || 0), 0);
    return (
        <div className="flex flex-col items-stretch" style={{ width: 90 }}>
            <div className="text-center text-[11px] font-bold text-slate-700 mb-0.5">{espessura ? `${espessura}mm` : '?mm'}</div>
            <div className="flex flex-col rounded overflow-hidden border border-slate-300 shadow-sm" style={{ height: altura }}>
                {laminas.map((l, idx) => {
                    const mm = parseFloat(l.mm) || 0;
                    const pct = total > 0 ? (mm / total) * 100 : 100 / laminas.length;
                    return (
                        <div
                            key={idx}
                            className="flex items-center justify-between px-2 font-bold text-white text-[10px] transition-all"
                            style={{
                                backgroundColor: l.mm ? TIPO_BG[l.tipo] : '#cbd5e1',
                                flexBasis: `${pct}%`,
                                minHeight: 16,
                                opacity: l.mm ? 1 : 0.4
                            }}
                        >
                            <span>{TIPO_LABEL[l.tipo]}</span>
                            <span>{l.mm || '?'}</span>
                        </div>
                    );
                })}
            </div>
            <div className="text-center text-[10px] text-slate-500 font-semibold mt-0.5 bg-slate-100 rounded">
                {total > 0 ? `${total.toFixed(1)}mm` : '—'}
            </div>
        </div>
    );
}

// Componente mini para exibir a composição selecionada no card
function MiniPilha({ composicao, composicaoEmBranco }) {
    const dados = composicao || composicaoEmBranco;
    if (!dados) return null;

    const laminas = composicao
        ? composicao.laminas.map((mm, i) => ({ mm, tipo: getTipoLamina(i, composicao.laminas.length) }))
        : composicaoEmBranco.laminas;

    const total = laminas.reduce((acc, l) => acc + (parseFloat(l.mm) || 0), 0);

    return (
        <div className="flex flex-col gap-0.5 mt-2">
            {laminas.map((l, idx) => (
                <div
                    key={idx}
                    className="flex items-center justify-between px-2 py-0.5 rounded text-[10px] font-bold text-white"
                    style={{ backgroundColor: TIPO_BG[l.tipo] }}
                >
                    <span>{TIPO_LABEL[l.tipo]}</span>
                    <span>{l.mm}mm</span>
                </div>
            ))}
            <div className="text-[10px] text-slate-400 text-right mt-0.5">Total: {total.toFixed(1)}mm</div>
        </div>
    );
}

// Componente exportado
export default function SeletorComposicao({ composicaoId, composicaoEmBranco, onSelect, onSelectEmBranco, espessura, camadas }) {
    const [modalAberto, setModalAberto] = useState(false);

    const composicaoAtual = COMPOSICOES_EXPORTACAO.find(c => c.id === composicaoId);
    const temSelecao = composicaoAtual || composicaoEmBranco;

    return (
        <div>
            <button
                onClick={() => setModalAberto(true)}
                className={`w-full flex items-center justify-between px-2 py-1.5 border-2 rounded-lg transition-colors text-xs ${
                    temSelecao
                        ? 'border-blue-400 bg-blue-50 text-blue-700'
                        : 'border-slate-300 bg-white hover:bg-slate-50 text-slate-600'
                }`}
            >
                <span className="font-semibold">
                    {composicaoAtual
                        ? `🧱 ${composicaoAtual.label}`
                        : composicaoEmBranco
                            ? `✏️ Em Branco (${composicaoEmBranco.numCamadas}C)`
                            : '🧱 Selecionar composição'}
                </span>
                <span className="text-slate-400">▼</span>
            </button>

            {/* Mini preview da composição selecionada */}
            {temSelecao && (
                <MiniPilha composicao={composicaoAtual} composicaoEmBranco={composicaoEmBranco} />
            )}

            {modalAberto && (
                <ModalComposicao
                    composicaoId={composicaoId}
                    composicaoEmBranco={composicaoEmBranco}
                    onSelect={onSelect}
                    onSelectEmBranco={onSelectEmBranco || (() => {})}
                    onClose={() => setModalAberto(false)}
                    espessura={espessura}
                    camadas={camadas}
                />
            )}
        </div>
    );
}