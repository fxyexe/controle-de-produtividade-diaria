import React from 'react';
import { Check } from 'lucide-react';

export default function FolhaSemanaPrint({ semana, onSelecionarPedido, pedidoSelecionadoId }) {
    const pedidos = semana?.pedidos || [];

    return (
        <div id="folha-semana-print" className="bg-white text-[11px] font-sans">
            {/* Cabeçalho */}
            <table className="w-full border-collapse mb-0" style={{ border: '2px solid black' }}>
                <tbody>
                    <tr>
                        <td style={{ border: '2px solid black', padding: '6px', width: '120px', verticalAlign: 'middle' }}>
                            <img
                                src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d5bf03adf_image.png"
                                alt="Brasnile"
                                style={{ height: '52px', objectFit: 'contain' }}
                            />
                        </td>
                        <td style={{ border: '2px solid black', padding: '6px', textAlign: 'center', verticalAlign: 'middle' }}>
                            <div style={{ fontSize: '18px', fontWeight: 'bold', letterSpacing: '1px' }}>CONTROLE DE PRODUÇÃO SEMANAL</div>
                        </td>
                        <td style={{ border: '2px solid black', padding: '6px', textAlign: 'center', verticalAlign: 'middle', width: '130px', lineHeight: '1.6' }}>
                            <div style={{ fontWeight: 'bold' }}>RP - 18</div>
                            <div>Revisão: 01</div>
                            <div>Data: 17/09/2024</div>
                            <div>Aprovado: Joelson</div>
                        </td>
                    </tr>
                    <tr>
                        <td style={{ border: '2px solid black', padding: '4px 8px' }}>
                            <span style={{ fontWeight: '600' }}>Produto:</span><br />Compensado
                        </td>
                        <td style={{ border: '2px solid black', padding: '4px 8px' }} colSpan={2}>
                            <span style={{ fontWeight: '600' }}>Sequência de Produção</span>
                        </td>
                    </tr>
                </tbody>
            </table>

            {/* Tabela de pedidos */}
            <table className="w-full border-collapse" style={{ border: '2px solid black', borderTop: 'none' }}>
                <thead>
                    <tr style={{ backgroundColor: '#15803d', color: 'white' }}>
                        <th colSpan={12} style={{ textAlign: 'center', fontWeight: 'bold', padding: '6px', border: '2px solid black', fontSize: '13px' }}>
                            Semana {semana?.numero_semana}
                            {semana?.descricao ? ` (${semana.descricao})` : ''}
                            {semana?.data_inicio && semana?.data_fim
                                ? ` (${semana.data_inicio.split('-').reverse().join('/')} – ${semana.data_fim.split('-').reverse().join('/')})`
                                : ''}
                        </th>
                    </tr>
                    <tr style={{ backgroundColor: '#e5e7eb', fontWeight: 'bold', textAlign: 'center' }}>
                        {['Cliente', 'Pedido', 'Qual.', 'Esp.', 'Cam.', 'Ch/Cx', 'Nº Cx', 'T. Chapa', 'Nº Cont.', 'Cx Feitas', 'HC Prontos', 'Observações', 'Dimensão', ''].map((col, i) => (
                            <th key={i} style={{ border: '1px solid black', padding: '4px 6px', whiteSpace: 'nowrap' }}>{col}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {pedidos.map((pedido, idx) => {
                        const selecionado = pedidoSelecionadoId === pedido.id;
                        const feitos = pedido.pacotes_feitos || 0;
                        const totalCx = pedido.n_cx || 0;
                        const concluido = pedido.concluido || (feitos >= totalCx && totalCx > 0);
                        const emProducao = !concluido && feitos > 0;

                        // N° Cont: quantidade total de containers = n_cx / cx_por_container
                        const nCont = pedido.cx_por_container > 0
                            ? Math.ceil(totalCx / pedido.cx_por_container)
                            : null;
                        const tipoContainer = pedido.n_container || 'HC';

                        // HC Prontos: a cada cx_por_container caixas feitas = 1 HC pronto
                        const hcProntos = pedido.cx_por_container > 0
                            ? Math.floor(feitos / pedido.cx_por_container)
                            : 0;

                        let bgColor;
                        if (concluido) bgColor = '#1d4ed8'; // azul forte
                        else if (selecionado) bgColor = '#fef08a'; // amarelo selecionado
                        else if (emProducao) bgColor = '#fef9c3'; // amarelo claro (em produção)
                        else bgColor = idx % 2 === 0 ? '#ffffff' : '#f9fafb';

                        const textColor = concluido ? 'white' : 'inherit';

                        return (
                            <tr
                                key={pedido.id || idx}
                                onClick={() => onSelecionarPedido && onSelecionarPedido(pedido, semana)}
                                style={{
                                    backgroundColor: bgColor,
                                    color: textColor,
                                    cursor: onSelecionarPedido ? 'pointer' : 'default',
                                    fontWeight: selecionado ? '600' : 'normal',
                                }}
                                className="hover:brightness-95 transition-all"
                            >
                                <td style={{ border: '1px solid black', padding: '4px 6px', textAlign: 'center' }}>{pedido.cliente}</td>
                                <td style={{ border: '1px solid black', padding: '4px 6px', textAlign: 'center' }}>{pedido.pedido}</td>
                                <td style={{ border: '1px solid black', padding: '4px 6px', textAlign: 'center' }}>{pedido.qualidade}</td>
                                <td style={{ border: '1px solid black', padding: '4px 6px', textAlign: 'center' }}>{pedido.espessura}</td>
                                <td style={{ border: '1px solid black', padding: '4px 6px', textAlign: 'center' }}>{pedido.camadas}</td>
                                <td style={{ border: '1px solid black', padding: '4px 6px', textAlign: 'center' }}>{pedido.ch_cx}</td>
                                <td style={{ border: '1px solid black', padding: '4px 6px', textAlign: 'center' }}>{totalCx}</td>
                                <td style={{ border: '1px solid black', padding: '4px 6px', textAlign: 'center' }}>{pedido.t_chapa}</td>
                                <td style={{ border: '1px solid black', padding: '4px 6px', textAlign: 'center' }}>
                                    {nCont !== null ? `${nCont} ${tipoContainer}` : tipoContainer}
                                </td>
                                <td style={{ border: '1px solid black', padding: '4px 6px', textAlign: 'center', fontWeight: 'bold' }}>
                                    {feitos > 0 ? `${feitos}/${totalCx}` : ''}
                                </td>
                                <td style={{ border: '1px solid black', padding: '4px 6px', textAlign: 'center', fontWeight: 'bold' }}>
                                    {hcProntos > 0 && nCont !== null ? `${hcProntos}/${nCont}` : ''}
                                </td>
                                <td style={{ border: '1px solid black', padding: '4px 6px' }}>{pedido.observacoes}</td>
                                <td style={{ border: '1px solid black', padding: '4px 6px', textAlign: 'center', whiteSpace: 'nowrap' }}>{pedido.dimensao}</td>
                                <td style={{ border: '1px solid black', padding: '4px 6px', textAlign: 'center', width: '32px' }}>
                                    {selecionado && !concluido && (
                                        <span style={{ background: '#ca8a04', color: 'white', borderRadius: '9999px', padding: '2px 6px', fontSize: '10px', fontWeight: 'bold', whiteSpace: 'nowrap' }}>
                                            EM PROD.
                                        </span>
                                    )}
                                    {concluido && (
                                        <Check style={{ width: '14px', height: '14px', color: 'white', margin: '0 auto' }} />
                                    )}
                                </td>
                            </tr>
                        );
                    })}

                    {/* Linhas vazias */}
                    {Array.from({ length: Math.max(0, 5 - pedidos.length) }).map((_, i) => (
                        <tr key={`empty-${i}`}>
                            {Array.from({ length: 14 }).map((_, j) => (
                                <td key={j} style={{ border: '1px solid black', padding: '4px 6px', height: '24px' }}>&nbsp;</td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>

            {onSelecionarPedido && (
                <div style={{ marginTop: '8px', fontSize: '10px', color: '#6b7280', textAlign: 'center' }}>
                    Clique em uma linha para marcar o pedido em produção
                </div>
            )}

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