import React from 'react';

const COLUNAS = [
    { key: 'produto', label: 'Produto', tipo: 'text', classe: 'min-w-[130px]' },
    { key: 'pedido', label: 'Pedido', tipo: 'text', classe: 'min-w-[100px]' },
    { key: 'cliente', label: 'Cliente', tipo: 'text', classe: 'min-w-[130px]' },
    { key: 'bitola', label: 'Bitola', tipo: 'text', classe: 'min-w-[85px]' },
    { key: 'alvo', label: 'Alvo', tipo: 'number', classe: 'w-[118px] min-w-[118px]' },
    { key: 'gramatura_1', label: 'Gramatura 1', tipo: 'number', classe: 'min-w-[95px]' },
    { key: 'gramatura_2', label: 'Gramatura 2', tipo: 'number', classe: 'min-w-[95px]' },
];

export default function TabelaGramatura({ blocos, onItem, bloqueada, expandido }) {
    return (
        <div className="border-2 border-t-0 border-slate-800 bg-white">
            <div className={`overflow-auto ${expandido ? '' : 'max-h-[62vh]'}`}>
                <table className="w-full border-collapse text-[13px]">
                    <thead className="sticky top-0 z-20 bg-slate-200">
                        <tr className="text-slate-800">
                            <th className="border border-slate-700 px-2 py-2 font-bold w-[88px]">Horas</th>
                            <th className="border border-slate-700 px-2 py-2 font-bold w-[58px]">Nº Pass.</th>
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
                        {blocos.map((bloco, bi) => (
                            <React.Fragment key={bi}>
                                {bloco.itens.map((item, ii) => (
                                    <tr key={`${bi}-${ii}`}>
                                        {ii === 0 && (
                                            <td
                                                rowSpan={bloco.itens.length}
                                                className="border border-slate-700 bg-slate-50 px-1 text-center text-xs font-semibold text-slate-700 tabular-nums align-middle"
                                            >
                                                {bloco.hora}
                                            </td>
                                        )}
                                        <td className="border border-slate-600 bg-slate-50 px-1 py-0 text-center text-[11px] font-semibold text-slate-600 tabular-nums">
                                            {item.pass}
                                        </td>
                                        {COLUNAS.map((col) =>
                                            col.key === 'alvo' ? (
                                                <td key={col.key} className="border border-slate-600 p-0">
                                                    <div className="flex items-center justify-center gap-1 px-1">
                                                        <input
                                                            type="number"
                                                            inputMode="decimal"
                                                            step="0.01"
                                                            value={item.alvo_min ?? ''}
                                                            onChange={(e) => onItem(bi, ii, 'alvo_min', e.target.value)}
                                                            readOnly={bloqueada}
                                                            className="w-[38px] h-7 bg-transparent text-center text-[13px] tabular-nums text-slate-900 focus:outline-none focus:bg-amber-50 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                                        />
                                                        <span className="text-[12px] font-semibold text-slate-700 select-none">à</span>
                                                        <input
                                                            type="number"
                                                            inputMode="decimal"
                                                            step="0.01"
                                                            value={item.alvo_max ?? ''}
                                                            onChange={(e) => onItem(bi, ii, 'alvo_max', e.target.value)}
                                                            readOnly={bloqueada}
                                                            className="w-[38px] h-7 bg-transparent text-center text-[13px] tabular-nums text-slate-900 focus:outline-none focus:bg-amber-50 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                                        />
                                                    </div>
                                                </td>
                                            ) : (
                                                <td key={col.key} className="border border-slate-600 p-0">
                                                    <input
                                                        type={col.tipo === 'number' ? 'number' : 'text'}
                                                        inputMode={col.tipo === 'number' ? 'decimal' : 'text'}
                                                        step="0.01"
                                                        value={item[col.key] ?? ''}
                                                        onChange={(e) => onItem(bi, ii, col.key, e.target.value)}
                                                        readOnly={bloqueada}
                                                        className={`w-full h-7 bg-transparent px-1.5 text-[13px] text-slate-900 focus:outline-none focus:bg-amber-50 ${
                                                            col.tipo === 'number' ? 'text-center tabular-nums' : ''
                                                        }`}
                                                    />
                                                </td>
                                            )
                                        )}
                                    </tr>
                                ))}
                            </React.Fragment>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}