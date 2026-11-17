import React from 'react';

const COLUNAS = [
    { key: 'capa', label: 'Capa', classe: 'min-w-[80px]' },
    { key: 'enchimento', label: 'Enchimento', classe: 'min-w-[90px]' },
    { key: 'miolo', label: 'Miolo', classe: 'min-w-[90px]' },
    { key: 'camadas', label: 'Camadas', classe: 'min-w-[80px]' },
];

export default function TabelaComposicoes({ composicoes, onCelula, bloqueada }) {
    return (
        <table className="w-full border-collapse text-[12px]">
            <tbody>
                {composicoes.map((linha, i) => (
                    <tr key={i}>
                        <td className="border border-slate-700 p-0">
                            <div className="flex items-center">
                                <span className="pl-1 pr-1 text-[10px] font-semibold text-slate-500 whitespace-nowrap">
                                    Cliente
                                </span>
                                <input
                                    value={linha.cliente_pedido || ''}
                                    onChange={(e) => onCelula(i, 'cliente_pedido', e.target.value)}
                                    readOnly={bloqueada}
                                    className="flex-1 min-w-0 h-6 bg-transparent px-1 text-[12px] focus:outline-none focus:bg-amber-50"
                                />
                                <span className="px-1 text-[10px] font-semibold text-slate-500 whitespace-nowrap">
                                    Nº Ped:
                                </span>
                            </div>
                        </td>
                        {COLUNAS.map((col) => (
                            <td key={col.key} className={`border border-slate-700 p-0 ${col.classe}`}>
                                <input
                                    value={linha[col.key] || ''}
                                    onChange={(e) => onCelula(i, col.key, e.target.value)}
                                    readOnly={bloqueada}
                                    className="w-full h-6 bg-transparent px-1 text-[12px] text-center focus:outline-none focus:bg-amber-50"
                                />
                            </td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}