import React from 'react';

export default function CabecalhoDocumento({ cabecalho, setCabecalho, bloqueado }) {
    const handleChange = (campo, valor) => {
        if (!setCabecalho) return;
        setCabecalho(prev => ({ ...prev, [campo]: valor }));
    };

    const inputClass = "w-full bg-transparent border-none outline-none focus:bg-blue-50 focus:ring-1 focus:ring-blue-300 rounded px-1 text-gray-700";
    const labelClass = "text-xs text-gray-500 whitespace-nowrap";

    return (
        <table className="w-full border-collapse" style={{ tableLayout: 'fixed' }}>
            <tbody>
                <tr>
                    {/* Logo */}
                    <td className="border border-black p-2 text-center align-middle" style={{ width: '30%' }}>
                        <img
                            src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d5bf03adf_image.png"
                            alt="Brasnile Industrial LTDA"
                            className="inline-block"
                            style={{ maxHeight: '60px', width: 'auto' }}
                        />
                    </td>

                    {/* Título central */}
                    <td className="border border-black p-2 text-center align-middle" style={{ width: '40%' }}>
                        {bloqueado ? (
                            <span className="font-bold text-gray-700 uppercase text-sm md:text-base">
                                {cabecalho.titulo_cabecalho || 'RECEBIMENTO DE TORAS'}
                            </span>
                        ) : (
                            <input
                                type="text"
                                value={cabecalho.titulo_cabecalho || ''}
                                onChange={(e) => handleChange('titulo_cabecalho', e.target.value)}
                                placeholder="RECEBIMENTO DE TORAS"
                                className={`${inputClass} font-bold uppercase text-sm md:text-base text-center`}
                            />
                        )}
                    </td>

                    {/* Metadados */}
                    <td className="border border-black p-2 align-middle" style={{ width: '30%' }}>
                        <table className="w-full border-collapse">
                            <tbody>
                                <tr>
                                    <td className={`${labelClass} pr-1 py-0.5`} style={{ width: '40%' }}>IT:</td>
                                    <td className="py-0.5">
                                        {bloqueado ? (
                                            <span className="text-xs text-gray-700">{cabecalho.it_numero || 'IT 01'}</span>
                                        ) : (
                                            <input
                                                type="text"
                                                value={cabecalho.it_numero || ''}
                                                onChange={(e) => handleChange('it_numero', e.target.value)}
                                                placeholder="IT 01"
                                                className={`${inputClass} text-xs`}
                                            />
                                        )}
                                    </td>
                                </tr>
                                <tr>
                                    <td className={`${labelClass} pr-1 py-0.5`}>Revisão:</td>
                                    <td className="py-0.5">
                                        {bloqueado ? (
                                            <span className="text-xs text-gray-700">{cabecalho.revisao || '05'}</span>
                                        ) : (
                                            <input
                                                type="text"
                                                value={cabecalho.revisao || ''}
                                                onChange={(e) => handleChange('revisao', e.target.value)}
                                                placeholder="05"
                                                className={`${inputClass} text-xs`}
                                            />
                                        )}
                                    </td>
                                </tr>
                                <tr>
                                    <td className={`${labelClass} pr-1 py-0.5`}>Data:</td>
                                    <td className="py-0.5">
                                        {bloqueado ? (
                                            <span className="text-xs text-gray-700">{cabecalho.data_doc || ''}</span>
                                        ) : (
                                            <input
                                                type="text"
                                                value={cabecalho.data_doc || ''}
                                                onChange={(e) => handleChange('data_doc', e.target.value)}
                                                placeholder=""
                                                className={`${inputClass} text-xs`}
                                            />
                                        )}
                                    </td>
                                </tr>
                                <tr>
                                    <td className={`${labelClass} pr-1 py-0.5`}>Aprovado:</td>
                                    <td className="py-0.5">
                                        {bloqueado ? (
                                            <span className="text-xs text-gray-700">{cabecalho.aprovado || ''}</span>
                                        ) : (
                                            <input
                                                type="text"
                                                value={cabecalho.aprovado || ''}
                                                onChange={(e) => handleChange('aprovado', e.target.value)}
                                                placeholder=""
                                                className={`${inputClass} text-xs`}
                                            />
                                        )}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </td>
                </tr>
            </tbody>
        </table>
    );
}