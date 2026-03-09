import React from 'react';

export default function FolhaSemanaPrint({ semana }) {
    const pedidos = semana?.pedidos || [];

    return (
        <div id="folha-semana-print" className="bg-white p-6 max-w-5xl mx-auto text-xs font-sans">
            {/* Cabeçalho */}
            <table className="w-full border-collapse border-2 border-black mb-0">
                <tbody>
                    <tr>
                        <td className="border-2 border-black p-2 w-28 align-middle">
                            <img
                                src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d6b3cd22b_image.png"
                                alt="Brasnile"
                                className="h-14 object-contain"
                            />
                        </td>
                        <td className="border-2 border-black p-2 text-center align-middle">
                            <div className="text-xl font-bold tracking-wide">CONTROLE DE PRODUÇÃO SEMANAL</div>
                        </td>
                        <td className="border-2 border-black p-2 text-center align-middle w-32 text-xs leading-relaxed">
                            <div className="font-bold">RP - 18</div>
                            <div>Revisão: 01</div>
                            <div>Data: 17/09/2024</div>
                            <div>Aprovado: Joelson</div>
                        </td>
                    </tr>
                    <tr>
                        <td className="border-2 border-black px-2 py-1">
                            <span className="font-semibold">Produto:</span> Compensado
                        </td>
                        <td className="border-2 border-black px-2 py-1" colSpan={2}>
                            <span className="font-semibold">Sequência de Produção</span>
                        </td>
                    </tr>
                </tbody>
            </table>

            {/* Header semana */}
            <table className="w-full border-collapse border-2 border-black border-t-0">
                <tbody>
                    <tr className="bg-green-700 text-white">
                        <td colSpan={11} className="text-center font-bold py-1 px-2 border-2 border-black text-sm">
                            Semana {semana?.numero_semana}
                            {semana?.descricao ? ` (${semana.descricao})` : ''}
                            {semana?.data_inicio && semana?.data_fim
                                ? ` (${semana.data_inicio.split('-').reverse().join('/')} – ${semana.data_fim.split('-').reverse().join('/')})`
                                : ''}
                        </td>
                    </tr>

                    {/* Cabeçalho colunas */}
                    <tr className="bg-gray-200 font-bold text-center text-xs">
                        {['Cliente', 'Pedido', 'Qual.', 'Esp.', 'Cam.', 'Ch/Cx', 'Nº Cx', 'T. Chapa', 'Nº Cont.', 'Observações', 'Dimensão'].map(col => (
                            <td key={col} className="border border-black px-1 py-1">{col}</td>
                        ))}
                    </tr>

                    {/* Linhas dos pedidos */}
                    {pedidos.map((pedido, idx) => (
                        <tr key={pedido.id || idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                            <td className="border border-black px-1 py-1 text-center">{pedido.cliente}</td>
                            <td className="border border-black px-1 py-1 text-center">{pedido.pedido}</td>
                            <td className="border border-black px-1 py-1 text-center">{pedido.qualidade}</td>
                            <td className="border border-black px-1 py-1 text-center">{pedido.espessura}</td>
                            <td className="border border-black px-1 py-1 text-center">{pedido.camadas}</td>
                            <td className="border border-black px-1 py-1 text-center">{pedido.ch_cx}</td>
                            <td className="border border-black px-1 py-1 text-center">{pedido.n_cx}</td>
                            <td className="border border-black px-1 py-1 text-center">{pedido.t_chapa}</td>
                            <td className="border border-black px-1 py-1 text-center">{pedido.n_container}</td>
                            <td className="border border-black px-1 py-1">{pedido.observacoes}</td>
                            <td className="border border-black px-1 py-1 text-center">{pedido.dimensao}</td>
                        </tr>
                    ))}

                    {/* Linhas vazias para completar */}
                    {Array.from({ length: Math.max(0, 5 - pedidos.length) }).map((_, i) => (
                        <tr key={`empty-${i}`}>
                            {Array.from({ length: 11 }).map((_, j) => (
                                <td key={j} className="border border-black px-1 py-3">&nbsp;</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>

            <style>{`
                @media print {
                    @page { size: A4 landscape; margin: 10mm; }
                    body * { visibility: hidden; }
                    #folha-semana-print, #folha-semana-print * { visibility: visible; }
                    #folha-semana-print { position: absolute; left: 0; top: 0; width: 100%; }
                }
            `}</style>
        </div>
    );
}