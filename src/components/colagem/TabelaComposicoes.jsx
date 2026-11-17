import React from 'react';

const COLUNAS = [
    { key: 'capa', label: 'Capa:' },
    { key: 'enchimento', label: 'Enchimento:' },
    { key: 'miolo', label: 'Miolo:' },
    { key: 'camadas', label: 'Camadas:' },
];

function Celula({ label, valor, onChange, bloqueada, larguraLabel }) {
    return (
        <div className="flex items-center h-6">
            <span
                className={`pl-1 pr-1 text-[10px] font-semibold text-slate-600 whitespace-nowrap ${larguraLabel || ''}`}
            >
                {label}
            </span>
            <input
                value={valor || ''}
                onChange={onChange}
                readOnly={bloqueada}
                className="flex-1 min-w-0 h-full bg-transparent px-1 text-[12px] text-slate-800 focus:outline-none focus:bg-amber-50"
            />
        </div>
    );
}

export default function TabelaComposicoes({ composicoes, onCelula, bloqueada }) {
    return (
        <table className="w-full border-collapse table-fixed text-[12px]">
            <tbody>
                {composicoes.map((linha, i) => (
                    <tr key={i}>
                        <td className="border border-slate-700 w-8 text-center text-[10px] text-slate-500">
                            {i + 1}
                        </td>
                        <td className="border border-slate-700 p-0 w-[32%]">
                            <Celula
                                label="Cliente Nº Ped:"
                                valor={linha.cliente_pedido}
                                onChange={(e) => onCelula(i, 'cliente_pedido', e.target.value)}
                                bloqueada={bloqueada}
                            />
                        </td>
                        {COLUNAS.map((col) => (
                            <td key={col.key} className="border border-slate-700 p-0">
                                <Celula
                                    label={col.label}
                                    valor={linha[col.key]}
                                    onChange={(e) => onCelula(i, col.key, e.target.value)}
                                    bloqueada={bloqueada}
                                />
                            </td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}