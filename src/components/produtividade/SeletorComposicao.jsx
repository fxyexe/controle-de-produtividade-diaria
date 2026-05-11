import React, { useState } from 'react';
import { COMPOSICOES_EXPORTACAO, getTipoLamina } from './ComposicoesCompensado';

const TIPO_CORES = {
    CAPA: 'bg-green-500 text-white',
    M_COLA: 'bg-blue-500 text-white',
    M_SECO: 'bg-red-500 text-white',
};

function VisualizacaoComposicao({ composicao }) {
    if (!composicao) return null;
    return (
        <div className="flex flex-col gap-0.5 mt-2">
            {composicao.laminas.map((lamina, idx) => {
                const tipo = getTipoLamina(idx, composicao.laminas.length);
                return (
                    <div key={idx} className={`flex items-center justify-between px-2 py-0.5 rounded text-xs font-semibold ${TIPO_CORES[tipo]}`}>
                        <span>{tipo === 'CAPA' ? 'CAPA' : tipo === 'M_COLA' ? 'M.COLA' : 'M.SECO'}</span>
                        <span>{lamina}mm</span>
                    </div>
                );
            })}
            <div className="text-[10px] text-slate-500 text-right mt-1">
                Total: {composicao.laminas.reduce((a, b) => a + b, 0).toFixed(1)}mm estimado
            </div>
        </div>
    );
}

export default function SeletorComposicao({ composicaoId, onSelect, espessura }) {
    const [aberto, setAberto] = useState(false);

    // Filtrar composições pela espessura do material (se disponível)
    const composicoesFiltradas = espessura
        ? COMPOSICOES_EXPORTACAO.filter(c => c.espessura === espessura)
        : COMPOSICOES_EXPORTACAO;

    const composicaoAtual = COMPOSICOES_EXPORTACAO.find(c => c.id === composicaoId);

    return (
        <div className="relative">
            <button
                onClick={() => setAberto(!aberto)}
                className="w-full flex items-center justify-between px-2 py-1.5 border border-slate-300 rounded-lg bg-white hover:bg-slate-50 transition-colors text-xs"
            >
                <span className="text-slate-700 font-medium">
                    {composicaoAtual
                        ? `${composicaoAtual.label} (${composicaoAtual.camadas}C)`
                        : '🧱 Selecionar composição'}
                </span>
                <span className="text-slate-400 ml-1">{aberto ? '▲' : '▼'}</span>
            </button>

            {aberto && (
                <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden" style={{ minWidth: 260 }}>
                    <div className="p-2 border-b border-slate-100 bg-slate-50">
                        <p className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">Composições Exportação</p>
                        {espessura && <p className="text-[10px] text-slate-500">Filtrado: {espessura}mm</p>}
                    </div>

                    <div className="max-h-72 overflow-y-auto">
                        {/* Agrupar por número de camadas */}
                        {[3, 5, 7, 9, 11, 13].map(numCamadas => {
                            const grupo = composicoesFiltradas.filter(c => c.camadas === numCamadas);
                            if (grupo.length === 0) return null;
                            return (
                                <div key={numCamadas}>
                                    <div className="px-3 py-1 bg-slate-100 sticky top-0">
                                        <span className="text-[10px] font-bold text-slate-500 uppercase">{numCamadas} Camadas</span>
                                    </div>
                                    {grupo.map(comp => (
                                        <button
                                            key={comp.id}
                                            onClick={() => {
                                                onSelect(comp.id);
                                                setAberto(false);
                                            }}
                                            className={`w-full flex items-center justify-between px-3 py-2 text-left hover:bg-blue-50 transition-colors border-b border-slate-100 ${composicaoId === comp.id ? 'bg-blue-100' : ''}`}
                                        >
                                            <div>
                                                <span className="text-xs font-semibold text-slate-800">{comp.label}</span>
                                                <div className="flex gap-0.5 mt-0.5 flex-wrap">
                                                    {comp.laminas.map((l, i) => {
                                                        const tipo = getTipoLamina(i, comp.laminas.length);
                                                        return (
                                                            <span key={i} className={`text-[9px] px-1 rounded font-bold ${
                                                                tipo === 'CAPA' ? 'bg-green-500 text-white' :
                                                                tipo === 'M_COLA' ? 'bg-blue-500 text-white' :
                                                                'bg-red-500 text-white'
                                                            }`}>
                                                                {l}
                                                            </span>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                            {composicaoId === comp.id && <span className="text-blue-600 text-sm">✓</span>}
                                        </button>
                                    ))}
                                </div>
                            );
                        })}

                        {composicoesFiltradas.length === 0 && (
                            <div className="p-4 text-center text-xs text-slate-500">
                                Nenhuma composição para {espessura}mm.<br />
                                <button
                                    className="text-blue-600 underline mt-1"
                                    onClick={() => {
                                        // Mostrar todas
                                    }}
                                >
                                    Ver todas
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="border-t border-slate-100 p-2">
                        <button
                            onClick={() => { onSelect(null); setAberto(false); }}
                            className="w-full text-xs text-slate-500 hover:text-red-600 py-1"
                        >
                            Remover seleção
                        </button>
                    </div>
                </div>
            )}

            {/* Visualização da composição selecionada */}
            {composicaoAtual && !aberto && (
                <VisualizacaoComposicao composicao={composicaoAtual} />
            )}
        </div>
    );
}