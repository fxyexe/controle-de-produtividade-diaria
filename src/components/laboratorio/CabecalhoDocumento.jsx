import React from 'react';

export default function CabecalhoDocumento({ cabecalho, setCabecalho, bloqueado }) {
    const handleChange = (campo, valor) => {
        if (!setCabecalho) return;
        setCabecalho(prev => ({ ...prev, [campo]: valor }));
    };

    const inputClass = "w-full bg-transparent border-none outline-none focus:bg-blue-50 focus:ring-1 focus:ring-blue-300 rounded text-center text-xs text-gray-700 px-1";

    const linhas = [
        { campo: 'it_numero', valor: cabecalho.it_numero || '', placeholder: 'IT 01' },
        { campo: 'revisao', valor: cabecalho.revisao ? `Revisão: ${cabecalho.revisao}` : '', placeholder: 'Revisão: 05' },
        { campo: 'data_doc', valor: cabecalho.data_doc ? `Data: ${cabecalho.data_doc}` : '', placeholder: 'Data: 11/06/2026' },
        { campo: 'aprovado', valor: cabecalho.aprovado ? `Aprovado: ${cabecalho.aprovado}` : '', placeholder: 'Aprovado: Joelson' },
    ];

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
                                className="w-full bg-transparent border-none outline-none focus:bg-blue-50 focus:ring-1 focus:ring-blue-300 rounded font-bold uppercase text-sm md:text-base text-center text-gray-700 px-1"
                            />
                        )}
                    </td>

                    {/* Metadados - 4 linhas centralizadas */}
                    <td className="border border-black p-1 align-middle" style={{ width: '30%' }}>
                        <div className="flex flex-col">
                            {linhas.map((linha, idx) => (
                                <div key={idx} className="py-0.5 text-center">
                                    {bloqueado ? (
                                        <span className="text-xs text-gray-700">{linha.valor || linha.placeholder}</span>
                                    ) : (
                                        <input
                                            type="text"
                                            value={linha.valor}
                                            onChange={(e) => {
                                                const raw = e.target.value;
                                                // Extrai o valor sem o prefixo para salvar
                                                if (linha.campo === 'revisao') {
                                                    const match = raw.match(/Revisão:\s*(.*)/);
                                                    handleChange('revisao', match ? match[1] : raw);
                                                } else if (linha.campo === 'data_doc') {
                                                    const match = raw.match(/Data:\s*(.*)/);
                                                    handleChange('data_doc', match ? match[1] : raw);
                                                } else if (linha.campo === 'aprovado') {
                                                    const match = raw.match(/Aprovado:\s*(.*)/);
                                                    handleChange('aprovado', match ? match[1] : raw);
                                                } else {
                                                    handleChange(linha.campo, raw);
                                                }
                                            }}
                                            placeholder={linha.placeholder}
                                            className={inputClass}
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