import React from 'react';
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function FolhaColagemView({ folha }) {
    return (
        <div id="folha-colagem-print" className="bg-white p-8 max-w-4xl mx-auto">
            {/* Cabeçalho */}
            <div className="border-4 border-black">
                <div className="flex items-stretch">
                    <div className="border-r-4 border-black p-4 flex items-center">
                        <div className="flex flex-col items-center">
                            <div className="w-16 h-16 bg-green-800 rounded flex items-center justify-center mb-2">
                                <span className="text-white font-bold text-2xl">🌲</span>
                            </div>
                            <div className="text-center">
                                <div className="font-bold text-lg">Brasnile®</div>
                                <div className="text-xs">Industrial Ltda</div>
                            </div>
                        </div>
                    </div>
                    <div className="flex-1 flex items-center justify-center border-r-4 border-black p-4">
                        <h1 className="text-3xl font-bold">PRODUÇÃO DA COLAGEM</h1>
                    </div>
                    <div className="p-4 text-center">
                        <div className="font-bold">RP-05</div>
                        <div className="text-sm">Revisão: 01</div>
                        <div className="text-sm">Data: {format(new Date(), 'dd/MM/yyyy')}</div>
                        <div className="text-sm">Aprovado: Mario</div>
                    </div>
                </div>

                {/* Data e Turno */}
                <div className="border-t-4 border-black p-3 flex items-center gap-8">
                    <div className="flex items-center gap-2">
                        <span className="font-bold">Data:</span>
                        <span className="text-blue-700 font-bold text-lg">
                            {format(parseISO(folha.data), 'dd/MM/yy')}
                        </span>
                    </div>
                    <div className="flex items-center gap-4">
                        <span className="font-bold">Turno:</span>
                        <div className="flex items-center gap-2">
                            <span className="border-2 border-black px-3 py-1">
                                {folha.turno === 'dia' ? '✓' : ' '} Dia
                            </span>
                            <span className="border-2 border-black px-3 py-1">
                                {folha.turno === 'noite' ? '✓' : ' '} Noite
                            </span>
                        </div>
                    </div>
                </div>

                {/* Tabela */}
                <div className="border-t-4 border-black">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-slate-200 border-b-4 border-black">
                                <th className="border-r-2 border-black p-2 text-center font-bold">
                                    Nº Pedido
                                </th>
                                <th className="border-r-2 border-black p-2 text-center font-bold">
                                    Espessura
                                </th>
                                <th className="border-r-2 border-black p-2 text-center font-bold">
                                    Dimensões
                                </th>
                                <th className="border-r-2 border-black p-2 text-center font-bold">
                                    Pcs
                                </th>
                                <th className="p-2 text-center font-bold">
                                    M³
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {folha.itens?.map((item, idx) => (
                                <tr key={idx} className="border-b-2 border-black">
                                    <td className="border-r-2 border-black p-2 text-center text-blue-700 font-bold">
                                        {item.pedido}
                                    </td>
                                    <td className="border-r-2 border-black p-2 text-center text-blue-700 font-bold">
                                        {item.espessura}
                                    </td>
                                    <td className="border-r-2 border-black p-2 text-center text-blue-700 font-bold">
                                        {item.dimensoes}
                                    </td>
                                    <td className="border-r-2 border-black p-2 text-center text-blue-700 font-bold">
                                        {item.pcs}
                                    </td>
                                    <td className="p-2 text-center text-blue-700 font-bold">
                                        {item.m3.toFixed(3)}
                                    </td>
                                </tr>
                            ))}
                            {/* Linhas vazias para preencher */}
                            {Array.from({ length: Math.max(0, 6 - (folha.itens?.length || 0)) }).map((_, idx) => (
                                <tr key={`empty-${idx}`} className="border-b-2 border-black">
                                    <td className="border-r-2 border-black p-2 h-12">&nbsp;</td>
                                    <td className="border-r-2 border-black p-2">&nbsp;</td>
                                    <td className="border-r-2 border-black p-2">&nbsp;</td>
                                    <td className="border-r-2 border-black p-2">&nbsp;</td>
                                    <td className="p-2">&nbsp;</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Total */}
                <div className="border-t-4 border-black flex justify-end">
                    <div className="border-l-4 border-black p-3 w-64 text-center">
                        <div className="font-bold mb-2">Total</div>
                        <div className="text-blue-700 font-bold text-2xl">
                            {folha.total_m3?.toFixed(3) || '0.000'}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}