import React from 'react';

const COLUNAS = [
    { key: 'produto', label: 'Produto', tipo: 'text', classe: 'min-w-[130px]' },
    { key: 'pedido', label: 'Pedido', tipo: 'text', classe: 'min-w-[100px]' },
    { key: 'cliente', label: 'Cliente', tipo: 'text', classe: 'min-w-[130px]' },
    { key: 'bitola', label: 'Bitola', tipo: 'text', classe: 'min-w-[85px]' },
    { key: 'alvo', label: 'Alvo', tipo: 'number', classe: 'min-w-[70px]' },
    { key: 'gramatura_1', label: 'Gramatura 1', tipo: 'number', classe: 'min-w-[95px]' },
    { key: 'gramatura_2', label: 'Gramatura 2', tipo: 'number', classe: 'min-w-[95px]' },
];

export default function TabelaGramatura({ blocos, onItem, bloqueada }) {
    return (
        <div className="border-2 border-t-0 border-slate-800 bg-white">
            <div className="overflow-auto max-h-[62vh]">
                <table className="w-full border-collapse text-[13px]">
                    <thead className="sticky top-0 z-20 bg-slate-200">
                        <tr className="text-slate-800">
                            <th className="border border-slate-700 px-2 py-2 font-bold w-[96px]">Horário</th>
                            {COLUNAS.map((col) => (
                                <th
                                    key={col.key}
                                    className={`border border-slate-700 px-2 py-2 font-bold ${col.classe}`}
                                >
                                    {col.label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {blocos.map((bloco, bi) => {
                            const item = bloco.itens[0] || {};
                            return (
                                <tr key={bi}>
                                    <td className="border border-slate-600 bg-slate-50 px-1 h-8 text-center text-[13px] font-semibold text-slate-700 tabular-nums">
                                        {bloco.hora}
                                    </td>
                                    {COLUNAS.map((col) => (
                                        <td key={col.key} className="border border-slate-600 p-0">
                                            <input
                                                type={col.tipo === 'number' ? 'number' : 'text'}
                                                inputMode={col.tipo === 'number' ? 'decimal' : 'text'}
                                                step="0.01"
                                                value={item[col.key] ?? ''}
                                                onChange={(e) => onItem(bi, 0, col.key, e.target.value)}
                                                readOnly={bloqueada}
                                                className={`w-full h-8 bg-transparent px-1.5 text-[13px] text-slate-900 focus:outline-none focus:bg-amber-50 ${
                                                    col.tipo === 'number' ? 'text-center tabular-nums' : ''
                                                }`}
                                            />
                                        </td>
                                    ))}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}