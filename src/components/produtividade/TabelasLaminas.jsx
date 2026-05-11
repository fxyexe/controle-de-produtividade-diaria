import React from 'react';
import { getTipoLamina } from './ComposicoesCompensado';

const TIPO_LABEL = { CAPA: 'CAPA', M_COLA: 'M.COLA', M_SECO: 'M.SECO' };
const TIPO_BG = { CAPA: 'bg-green-500', M_COLA: 'bg-blue-500', M_SECO: 'bg-red-500' };
const TIPO_TEXT = { CAPA: 'text-green-700', M_COLA: 'text-blue-700', M_SECO: 'text-red-700' };
const TIPO_BG_LIGHT = { CAPA: 'bg-green-50 border-green-200', M_COLA: 'bg-blue-50 border-blue-200', M_SECO: 'bg-red-50 border-red-200' };

// Dimensões da lâmina por dimensão do painel
const DIMENSOES_LAMINA = {
    '2440x1220': { comp: 2.52, larg: 1.28 },
    '2500x1250': { comp: 2.57, larg: 1.30 },
};

// Tenta detectar a chave de dimensão a partir do campo dimensao do pedido
function getDimensaoLamina(dimensao) {
    if (!dimensao) return null;
    const normalizado = dimensao.replace(/\s/g, '').replace('mm', '').replace('MM', '');
    if (normalizado.includes('2500') && normalizado.includes('1250')) return DIMENSOES_LAMINA['2500x1250'];
    if (normalizado.includes('2440') && normalizado.includes('1220')) return DIMENSOES_LAMINA['2440x1220'];
    return null;
}

// Extrai lâminas de qualquer composição (cadastrada ou em branco)
function getLaminas(composicaoAtual, composicaoEmBranco) {
    if (composicaoAtual) {
        return composicaoAtual.laminas.map((mm, i) => ({
            tipo: getTipoLamina(i, composicaoAtual.laminas.length),
            mm
        }));
    }
    if (composicaoEmBranco?.laminas) {
        return composicaoEmBranco.laminas.map((l, i) => ({
            tipo: getTipoLamina(i, composicaoEmBranco.laminas.length),
            mm: parseFloat(l.mm) || 0
        }));
    }
    return [];
}

// Soma mm por tipo para calcular m³ (mm médio por tipo = soma dos mm daquele tipo / qtd)
function somarMmPorTipo(laminas) {
    const soma = { CAPA: 0, M_COLA: 0, M_SECO: 0 };
    laminas.forEach(l => { if (soma[l.tipo] !== undefined) soma[l.tipo] += l.mm; });
    return soma;
}

// Conta quantas vezes cada tipo aparece nas lâminas
function contarTipos(laminas) {
    const contagem = { CAPA: 0, M_COLA: 0, M_SECO: 0 };
    laminas.forEach(l => { if (contagem[l.tipo] !== undefined) contagem[l.tipo]++; });
    return contagem;
}

// Calcula m³ total de um tipo para uma dada quantidade de peças
// m³ = (mmMedioDoTipo / 1000) * comp * larg * qtdPecas
function calcularM3Tipo(mmSoma, qtdLaminas, dimLamina, qtdPecas) {
    if (!dimLamina || qtdLaminas === 0 || qtdPecas <= 0) return null;
    const mmMedio = mmSoma / qtdLaminas;
    return (mmMedio / 1000) * dimLamina.comp * dimLamina.larg * qtdPecas;
}

// Tabela de necessidade total do pedido
function TabelaNecessidadeTotal({ totalPedido, contagem, somasMm, dimLamina }) {
    const fator = totalPedido / 0.9;
    const tipos = ['CAPA', 'M_COLA', 'M_SECO'];

    return (
        <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-2">
                <div className="w-2 h-2 rounded-full bg-indigo-500" />
                <p className="text-[10px] font-bold text-slate-700 uppercase tracking-wide">
                    📦 Lâminas para o Pedido Total
                </p>
            </div>
            <div className="text-[10px] text-slate-400 mb-2">
                {totalPedido} pçs ÷ 0,9 = {fator.toFixed(0)} un. base
            </div>
            <table className="w-full text-xs border border-slate-200 rounded overflow-hidden">
                <thead>
                    <tr className="bg-slate-100">
                        <th className="px-2 py-1.5 text-left font-bold text-slate-600">Tipo</th>
                        <th className="px-2 py-1.5 text-center font-bold text-slate-600">Qtd</th>
                        <th className="px-2 py-1.5 text-center font-bold text-slate-600">Total Lâm.</th>
                        {dimLamina && <th className="px-2 py-1.5 text-center font-bold text-slate-600">M³</th>}
                    </tr>
                </thead>
                <tbody>
                    {tipos.map(tipo => {
                        const qtdLam = contagem[tipo] > 0 ? Math.ceil(fator * contagem[tipo]) : null;
                        const m3 = dimLamina && contagem[tipo] > 0
                            ? calcularM3Tipo(somasMm[tipo], contagem[tipo], dimLamina, Math.ceil(fator * contagem[tipo]))
                            : null;
                        return (
                            <tr key={tipo} className={`border-t border-slate-200 ${TIPO_BG_LIGHT[tipo]}`}>
                                <td className="px-2 py-1.5">
                                    <span className={`inline-flex items-center gap-1 font-bold text-[10px] ${TIPO_TEXT[tipo]}`}>
                                        <span className={`w-2 h-2 rounded-full ${TIPO_BG[tipo]}`} />
                                        {TIPO_LABEL[tipo]}
                                    </span>
                                </td>
                                <td className="px-2 py-1.5 text-center font-semibold text-slate-700">
                                    {contagem[tipo]}x
                                </td>
                                <td className="px-2 py-1.5 text-center font-bold text-slate-800">
                                    {qtdLam ?? '—'}
                                </td>
                                {dimLamina && (
                                    <td className="px-2 py-1.5 text-center font-bold text-indigo-700">
                                        {m3 !== null ? `${m3.toFixed(3)}` : '—'}
                                    </td>
                                )}
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

// Tabela de lâminas que AINDA FALTAM (baseado no restante)
function TabelaLaminasFaltam({ faltante, contagem, somasMm, dimLamina }) {
    const tipos = ['CAPA', 'M_COLA', 'M_SECO'];

    if (faltante <= 0) {
        return (
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-2">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <p className="text-[10px] font-bold text-slate-700 uppercase tracking-wide">
                        ✅ Lâminas p/ Fechar o Saldo
                    </p>
                </div>
                <div className="flex items-center justify-center h-16 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-xs font-bold text-green-600">🎉 Pedido concluído!</p>
                </div>
            </div>
        );
    }

    const fator = faltante / 0.9;

    return (
        <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-2">
                <div className="w-2 h-2 rounded-full bg-orange-500" />
                <p className="text-[10px] font-bold text-slate-700 uppercase tracking-wide">
                    🔄 Lâminas p/ Fechar o Saldo
                </p>
            </div>
            <div className="text-[10px] text-slate-400 mb-2">
                {faltante} pçs restantes ÷ 0,9 = {fator.toFixed(0)} un. base
            </div>
            <table className="w-full text-xs border border-slate-200 rounded overflow-hidden">
                <thead>
                    <tr className="bg-slate-100">
                        <th className="px-2 py-1.5 text-left font-bold text-slate-600">Tipo</th>
                        <th className="px-2 py-1.5 text-center font-bold text-slate-600">Qtd</th>
                        <th className="px-2 py-1.5 text-center font-bold text-slate-600">Faltam</th>
                        {dimLamina && <th className="px-2 py-1.5 text-center font-bold text-slate-600">M³</th>}
                    </tr>
                </thead>
                <tbody>
                    {tipos.map(tipo => {
                        const qtdLam = contagem[tipo] > 0 ? Math.ceil(fator * contagem[tipo]) : null;
                        const m3 = dimLamina && contagem[tipo] > 0
                            ? calcularM3Tipo(somasMm[tipo], contagem[tipo], dimLamina, Math.ceil(fator * contagem[tipo]))
                            : null;
                        return (
                            <tr key={tipo} className={`border-t border-slate-200 ${TIPO_BG_LIGHT[tipo]}`}>
                                <td className="px-2 py-1.5">
                                    <span className={`inline-flex items-center gap-1 font-bold text-[10px] ${TIPO_TEXT[tipo]}`}>
                                        <span className={`w-2 h-2 rounded-full ${TIPO_BG[tipo]}`} />
                                        {TIPO_LABEL[tipo]}
                                    </span>
                                </td>
                                <td className="px-2 py-1.5 text-center font-semibold text-slate-700">
                                    {contagem[tipo]}x
                                </td>
                                <td className={`px-2 py-1.5 text-center font-bold ${qtdLam !== null ? 'text-orange-600' : 'text-slate-400'}`}>
                                    {qtdLam ?? '—'}
                                </td>
                                {dimLamina && (
                                    <td className="px-2 py-1.5 text-center font-bold text-orange-700">
                                        {m3 !== null ? `${m3.toFixed(3)}` : '—'}
                                    </td>
                                )}
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

// Componente principal exportado
export default function TabelasLaminas({ pedido, composicaoAtual, totalPedido, produzidoTotal }) {
    const faltante = Math.max(0, totalPedido - produzidoTotal);

    const temComposicao = composicaoAtual || pedido?.composicao_em_branco;
    if (!temComposicao || totalPedido <= 0) return null;

    const laminas = getLaminas(composicaoAtual, pedido?.composicao_em_branco);
    if (laminas.length === 0) return null;

    const contagem = contarTipos(laminas);
    const somasMm = somarMmPorTipo(laminas);
    const dimLamina = getDimensaoLamina(pedido?.dimensao);

    return (
        <div className="mt-3 border-t border-slate-200 pt-3">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                📊 Necessidade de Lâminas
            </p>
            {dimLamina && (
                <p className="text-[10px] text-slate-400 mb-3">
                    Lâmina: {dimLamina.comp}m × {dimLamina.larg}m
                </p>
            )}
            {!dimLamina && (
                <p className="text-[10px] text-amber-500 mb-3">
                    ⚠️ Dimensão não reconhecida — M³ não calculado (use 2440x1220 ou 2500x1250)
                </p>
            )}
            <div className="flex gap-3">
                <TabelaNecessidadeTotal totalPedido={totalPedido} contagem={contagem} somasMm={somasMm} dimLamina={dimLamina} />
                <div className="w-px bg-slate-200 shrink-0" />
                <TabelaLaminasFaltam faltante={faltante} contagem={contagem} somasMm={somasMm} dimLamina={dimLamina} />
            </div>
        </div>
    );
}