import React, { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

export default function EtiquetaImpressao({ material, onPrintComplete }) {
    const barcodeRef = useRef(null);

    useEffect(() => {
        if (barcodeRef.current && material.codigo_barras) {
            try {
                JsBarcode(barcodeRef.current, material.codigo_barras, {
                    format: 'CODE128',
                    width: 2,
                    height: 55,
                    displayValue: true,
                    fontSize: 11,
                    margin: 2
                });
            } catch (error) {
                console.error('Erro ao gerar código de barras:', error);
            }
        }
    }, [material.codigo_barras]);

    const formatarData = () => {
        const data = new Date();
        const dia = String(data.getDate()).padStart(2, '0');
        const mes = String(data.getMonth() + 1).padStart(2, '0');
        const ano = data.getFullYear();
        const horas = String(data.getHours()).padStart(2, '0');
        const minutos = String(data.getMinutes()).padStart(2, '0');
        const segundos = String(data.getSeconds()).padStart(2, '0');
        return `${dia}/${mes}/${ano} ${horas}:${minutos}:${segundos}`;
    };

    const calcularDensidade = () => {
        const peso = parseFloat(material.peso_kg) || 0;
        const m3 = parseFloat(material.m3_pacote) || 0;
        if (peso === 0 || m3 === 0) return '0';
        return (peso / m3).toFixed(1);
    };

    const formatarDimensoes = () => {
        const comp = ((parseFloat(material.comprimento) || 0) / 1000).toFixed(2);
        const larg = ((parseFloat(material.largura) || 0) / 1000).toFixed(2);
        const bitola = parseFloat(material.bitola_mm) || 0;
        return `${comp} X ${larg} X ${bitola < 10 ? '0' + bitola : bitola}MM`;
    };

    const certs = material.certificados?.length ? material.certificados.join(' / ') : 'FSC / CARB';

    return (
        <div className="etiqueta-container" style={{ display: 'none' }}>
            <div className="etiqueta-content" style={{
                width: '100mm',
                height: '75mm',
                padding: '3mm',
                fontFamily: 'Arial, sans-serif',
                fontSize: '9pt',
                backgroundColor: 'white',
                color: 'black',
                display: 'flex',
                flexDirection: 'column',
                boxSizing: 'border-box',
            }}>
                {/* Data - topo direito */}
                <div style={{ textAlign: 'right', fontSize: '8pt', marginBottom: '1mm' }}>
                    {formatarData()}
                </div>

                {/* Título */}
                <div style={{
                    textAlign: 'center',
                    fontWeight: 'bold',
                    fontSize: '10pt',
                    marginBottom: '1mm',
                    lineHeight: '1.2'
                }}>
                    COMPENSADO EXPORTAÇÃO {formatarDimensoes()}
                </div>

                {/* Acabamento */}
                <div style={{
                    textAlign: 'center',
                    fontWeight: 'bold',
                    fontSize: '10pt',
                    marginBottom: '2mm'
                }}>
                    {material.acabamento || 'C+ / B'}
                </div>

                {/* Corpo: dados esquerda | dados direita */}
                <div style={{ display: 'flex', gap: '3mm', flex: 1 }}>
                    {/* Coluna Esquerda */}
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5mm', fontSize: '8.5pt' }}>
                        <div><strong>Quantidade:</strong> {material.chapas}</div>
                        <div><strong>Densidade:</strong> {calcularDensidade()} Kg/M³</div>
                        <div><strong>Certificados:</strong> {certs}</div>
                        <div><strong>Lote:</strong> {material.lote || ''}</div>
                        <div><strong>Qualidade:</strong> <strong>{material.qualidade || '1 qualidade'} - PLAUT</strong></div>
                    </div>

                    {/* Coluna Direita */}
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5mm', fontSize: '8.5pt' }}>
                        <div><strong>Volume:</strong> {(parseFloat(material.m3_pacote) || 0).toFixed(3)} M³</div>
                        <div><strong>Peso:</strong> {(parseFloat(material.peso_kg) || 0).toFixed(3)} Kg</div>
                        <div><strong>P.O.:</strong> {material.po || ''}</div>
                        <div><strong>Espécie:</strong> Pinus</div>
                    </div>
                </div>

                {/* Código de Barras - rodapé */}
                <div style={{ textAlign: 'center', marginTop: '2mm' }}>
                    <svg ref={barcodeRef}></svg>
                </div>
            </div>

            <style>{`
                @media print {
                    @page {
                        size: 100mm 75mm;
                        margin: 0;
                        -webkit-print-color-adjust: exact;
                    }
                    html, body {
                        margin: 0 !important;
                        padding: 0 !important;
                    }
                    body * {
                        visibility: hidden;
                    }
                    .etiqueta-container,
                    .etiqueta-container * {
                        visibility: visible;
                    }
                    .etiqueta-container {
                        position: absolute;
                        left: 0;
                        top: 0;
                        width: 100mm;
                        height: 75mm;
                        display: block !important;
                    }
                }
            `}</style>
        </div>
    );
}