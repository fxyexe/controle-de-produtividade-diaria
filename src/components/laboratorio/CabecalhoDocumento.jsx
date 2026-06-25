import React from 'react';

export default function CabecalhoDocumento({ cabecalho, setCabecalho, bloqueado }) {
    const handleChange = (campo, valor) => {
        if (!setCabecalho) return;
        setCabecalho(prev => ({ ...prev, [campo]: valor }));
    };

    const inputBase = "w-full bg-transparent text-center font-bold text-gray-600 uppercase text-sm outline-none focus:bg-blue-50 focus:ring-1 focus:ring-blue-300 rounded px-1 py-0.5";

    return (
        <div className="border-2 border-black flex items-stretch doc-header">
            {/* Coluna 1 - Logo */}
            <div className="border-r-2 border-black p-2 flex items-center justify-center" style={{ minWidth: '200px' }}>
                <img
                    src="https://media.base44.com/images/public/6932e02052a59cfe50d4ca00/22a9c3fab_image.png"
                    alt="Brasnile Industrial Ltda"
                    className="h-16 w-auto object-contain"
                />
            </div>
            {/* Coluna 2 - Título central editável */}
            <div className="border-r-2 border-black flex-1 flex items-center justify-center p-2">
                {bloqueado ? (
                    <span className="font-bold text-gray-600 uppercase text-sm text-center">
                        {cabecalho.titulo_cabecalho || 'RECEBIMENTO DE TORAS'}
                    </span>
                ) : (
                    <input
                        type="text"
                        value={cabecalho.titulo_cabecalho || ''}
                        onChange={(e) => handleChange('titulo_cabecalho', e.target.value)}
                        placeholder="RECEBIMENTO DE TORAS"
                        className={inputBase}
                    />
                )}
            </div>
            {/* Coluna 3 - Metadados editáveis */}
            <div className="p-2 flex flex-col justify-center items-end gap-0.5" style={{ minWidth: '150px' }}>
                {['it_numero', 'revisao', 'data_doc', 'aprovado'].map((campo, idx) => {
                    const labels = { it_numero: '', revisao: 'Revisão: ', data_doc: 'Data: ', aprovado: 'Aprovado: ' };
                    const placeholders = { it_numero: 'IT 01', revisao: '05', data_doc: '11/06/2026', aprovado: 'Joelson' };
                    return (
                        <div key={campo} className="flex items-center gap-1 text-xs text-gray-700">
                            {labels[campo] && <span className="font-medium">{labels[campo]}</span>}
                            {bloqueado ? (
                                <span>{cabecalho[campo] || placeholders[campo]}</span>
                            ) : (
                                <input
                                    type="text"
                                    value={cabecalho[campo] || ''}
                                    onChange={(e) => handleChange(campo, e.target.value)}
                                    placeholder={placeholders[campo]}
                                    className="bg-transparent text-right text-xs outline-none focus:bg-blue-50 focus:ring-1 focus:ring-blue-300 rounded px-1 py-0.5"
                                    style={{ width: idx === 0 ? '60px' : '90px' }}
                                />
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}