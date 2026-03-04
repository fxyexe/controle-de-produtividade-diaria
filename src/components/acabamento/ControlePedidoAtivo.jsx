import React from 'react';
import { Package, CheckCircle, Box } from 'lucide-react';

export default function ControlePedidoAtivo({ pedido }) {
    if (!pedido) return null;

    const feitos = pedido.pacotes_feitos || 0;
    const totalCx = pedido.n_cx || 0;
    const cxCont = pedido.cx_por_container || 0;
    const containersCompletos = cxCont > 0 ? Math.floor(feitos / cxCont) : 0;
    const caixasNoContainerAtual = cxCont > 0 ? feitos % cxCont : 0;
    const progresso = totalCx > 0 ? Math.min((feitos / totalCx) * 100, 100) : 0;
    const concluido = pedido.concluido || (totalCx > 0 && feitos >= totalCx);

    return (
        <div className={`px-3 py-2 flex items-center gap-4 text-xs border-b ${concluido ? 'bg-blue-900 text-white border-blue-700' : 'bg-yellow-50 text-gray-800 border-yellow-300'}`}>
            <div className="flex items-center gap-1.5 font-bold">
                <Package className="w-3.5 h-3.5" />
                <span>OP: {pedido.pedido}</span>
                <span className="font-normal opacity-70">| {pedido.cliente}</span>
            </div>

            {/* Progresso caixas */}
            <div className="flex items-center gap-2">
                <span className={concluido ? 'text-blue-200' : 'text-gray-500'}>Cx: {feitos}/{totalCx}</span>
                <div className={`w-24 h-2 rounded-full ${concluido ? 'bg-blue-700' : 'bg-gray-200'}`}>
                    <div
                        className={`h-full rounded-full transition-all ${concluido ? 'bg-blue-300' : 'bg-green-500'}`}
                        style={{ width: `${progresso}%` }}
                    />
                </div>
                <span className={concluido ? 'text-blue-200' : 'text-gray-500'}>{progresso.toFixed(0)}%</span>
            </div>

            {/* Containers */}
            {cxCont > 0 && (
                <div className={`flex items-center gap-1 ${concluido ? 'text-blue-200' : 'text-gray-600'}`}>
                    <Box className="w-3.5 h-3.5" />
                    <span><b>{containersCompletos}</b> cont. completo{containersCompletos !== 1 ? 's' : ''}</span>
                    {caixasNoContainerAtual > 0 && (
                        <span className={`ml-1 px-1.5 py-0.5 rounded font-bold ${concluido ? 'bg-blue-700 text-blue-100' : 'bg-orange-200 text-orange-800'}`}>
                            +{caixasNoContainerAtual}/{cxCont} cx
                        </span>
                    )}
                </div>
            )}

            {concluido && (
                <div className="ml-auto flex items-center gap-1 text-green-300 font-bold">
                    <CheckCircle className="w-4 h-4" /> CONCLUÍDO
                </div>
            )}
        </div>
    );
}