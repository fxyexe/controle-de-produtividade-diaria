import React from 'react';

export default function CabecalhoDocumento({ cabecalho, setCabecalho, bloqueado }) {
    const handleChange = (campo, valor) => {
        if (!setCabecalho) return;
        setCabecalho(prev => ({ ...prev, [campo]: valor }));
    };

    const inputBase = "w-full bg-transparent text-gray-600 uppercase text-sm outline-none focus:bg-blue-50 focus:ring-1 focus:ring-blue-300 rounded px-1 py-0.5";

    const metaData = [
        { campo: 'it_numero', label: '', placeholder: 'IT 01', width: '70px' },
        { campo: 'revisao', label: 'Revisão: ', placeholder: '05', width: '60px' },
        { campo: 'data_doc', label: 'Data: ', placeholder: '11/08/2026', width: '90px' },
        { campo: 'aprovado', label: 'Aprovado: ', placeholder: 'Joelson', width: '90px' },
    ];

    return (
        <table className="doc-header w-full border-collapse" style={{ border: '1px solid #000' }}>
            <tbody>
                <tr>
                    {/* Coluna 1 - Logo */}
                    <td
                        className="p-2 align-middle text-center"
                        style={{ border: '1px solid #000', width: '200px' }}
                    >
                        <img
                            src="https://media.base44.com/images/public/6932e02052a59cfe50d4ca00/22a9c3fab_image.png"
                            alt="Brasnile Industrial Ltda"
                            className="h-16 w-auto object-contain mx-auto"
                        />
                    </td>
                    {/* Coluna 2 - Título central editável */}
                    <td
                        className="p-2 align-middle text-center"
                        style={{ border: '1px solid #000' }}
                    >
                        {bloqueado ? (
                            <span className="font-bold text-gray-600 uppercase text-sm text-center block">
                                {cabecalho.titulo_cabecalho || 'RECEBIMENTO DE TORAS'}
                            </span>
                        ) : (
                            <input
                                type="text"
                                value={cabecalho.titulo_cabecalho || ''}
                                onChange={(e) => handleChange('titulo_cabecalho', e.target.value)}
                                placeholder="RECEBIMENTO DE TORAS"
                                className={inputBase + ' text-center'}
                            />
                        )}
                    </td>
                    {/* Coluna 3 - Metadados editáveis */}
                    <td
                        className="p-2 align-middle"
                        style={{ border: '1px solid #000', width: '180px' }}
                    >
                        <div className="flex flex-col gap-0.5">
                            {metaData.map(({ campo, label, placeholder, width }) => (
                                <div key={campo} className="flex items-center text-xs text-gray-600">
                                    {label && <span className="font-medium whitespace-nowrap">{label}</span>}
                                    {bloqueado ? (
                                        <span>{cabecalho[campo] || placeholder}</span>
                                    ) : (
                                        <input
                                            type="text"
                                            value={cabecalho[campo] || ''}
                                            onChange={(e) => handleChange(campo, e.target.value)}
                                            placeholder={placeholder}
                                            className="bg-transparent text-left text-xs text-gray-600 outline-none focus:bg-blue-50 focus:ring-1 focus:ring-blue-300 rounded px-1 py-0.5"
                                            style={{ width }}
                                        />
                                    )}
                                </div>
                            ))}
                        </div>
                    </td>
                </tr>
            </tbody>
        </table>
    );
}