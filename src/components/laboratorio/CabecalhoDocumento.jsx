import React from 'react';

export default function CabecalhoDocumento({ cabecalho, setCabecalho, bloqueado }) {
    const handleChange = (campo, valor) => {
        if (!setCabecalho) return;
        setCabecalho(prev => ({ ...prev, [campo]: valor }));
    };

    const transparentInput = "absolute bg-transparent border-none outline-none focus:bg-blue-50 focus:ring-1 focus:ring-blue-300 rounded text-center";

    return (
        <div className="relative w-full" style={{ maxWidth: '100%' }}>
            {/* Imagem do cabeçalho como base */}
            <img
                src="https://media.base44.com/images/public/6932e02052a59cfe50d4ca00/376ced235_image.png"
                alt="Cabeçalho"
                className="block w-full"
                style={{ height: 'auto', display: 'block' }}
            />

            {/* Campo editável do título central */}
            <div
                className="absolute flex items-center justify-center"
                style={{
                    left: '25%',
                    right: '28%',
                    top: '0',
                    bottom: '0',
                }}
            >
                {bloqueado ? (
                    <span className="font-bold text-gray-600 uppercase text-center text-sm md:text-base lg:text-lg">
                        {cabecalho.titulo_cabecalho || 'RECEBIMENTO DE TORAS'}
                    </span>
                ) : (
                    <input
                        type="text"
                        value={cabecalho.titulo_cabecalho || ''}
                        onChange={(e) => handleChange('titulo_cabecalho', e.target.value)}
                        placeholder="RECEBIMENTO DE TORAS"
                        className="w-full font-bold text-gray-600 uppercase text-center text-sm md:text-base lg:text-lg bg-transparent border-none outline-none focus:bg-blue-50 focus:ring-1 focus:ring-blue-300 rounded px-2"
                    />
                )}
            </div>

            {/* Campo editável IT */}
            <div className="absolute" style={{ right: '3%', top: '10%', width: '22%' }}>
                {bloqueado ? (
                    <span className="text-xs text-gray-600">{cabecalho.it_numero || 'IT 01'}</span>
                ) : (
                    <input
                        type="text"
                        value={cabecalho.it_numero || ''}
                        onChange={(e) => handleChange('it_numero', e.target.value)}
                        placeholder="IT 01"
                        className="w-full text-xs text-gray-600 bg-transparent border-none outline-none focus:bg-blue-50 focus:ring-1 focus:ring-blue-300 rounded px-1"
                    />
                )}
            </div>

            {/* Campo editável Revisão */}
            <div className="absolute" style={{ right: '3%', top: '34%', width: '22%' }}>
                {bloqueado ? (
                    <span className="text-xs text-gray-600">Revisão: {cabecalho.revisao || '05'}</span>
                ) : (
                    <div className="flex items-center text-xs text-gray-600">
                        <span className="whitespace-nowrap">Revisão: </span>
                        <input
                            type="text"
                            value={cabecalho.revisao || ''}
                            onChange={(e) => handleChange('revisao', e.target.value)}
                            placeholder="05"
                            className="flex-1 min-w-0 text-xs text-gray-600 bg-transparent border-none outline-none focus:bg-blue-50 focus:ring-1 focus:ring-blue-300 rounded px-1"
                        />
                    </div>
                )}
            </div>

            {/* Campo editável Data */}
            <div className="absolute" style={{ right: '3%', top: '58%', width: '22%' }}>
                {bloqueado ? (
                    <span className="text-xs text-gray-600">Data: {cabecalho.data_doc || ''}</span>
                ) : (
                    <div className="flex items-center text-xs text-gray-600">
                        <span className="whitespace-nowrap">Data: </span>
                        <input
                            type="text"
                            value={cabecalho.data_doc || ''}
                            onChange={(e) => handleChange('data_doc', e.target.value)}
                            placeholder="11/08/2026"
                            className="flex-1 min-w-0 text-xs text-gray-600 bg-transparent border-none outline-none focus:bg-blue-50 focus:ring-1 focus:ring-blue-300 rounded px-1"
                        />
                    </div>
                )}
            </div>

            {/* Campo editável Aprovado */}
            <div className="absolute" style={{ right: '3%', top: '82%', width: '22%' }}>
                {bloqueado ? (
                    <span className="text-xs text-gray-600">Aprovado: {cabecalho.aprovado || ''}</span>
                ) : (
                    <div className="flex items-center text-xs text-gray-600">
                        <span className="whitespace-nowrap">Aprovado: </span>
                        <input
                            type="text"
                            value={cabecalho.aprovado || ''}
                            onChange={(e) => handleChange('aprovado', e.target.value)}
                            placeholder="Joelson"
                            className="flex-1 min-w-0 text-xs text-gray-600 bg-transparent border-none outline-none focus:bg-blue-50 focus:ring-1 focus:ring-blue-300 rounded px-1"
                        />
                    </div>
                )}
            </div>
        </div>
    );
}