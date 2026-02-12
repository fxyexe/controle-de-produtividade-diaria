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
                    height: 60,
                    displayValue: true,
                    fontSize: 14,
                    margin: 5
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
        return `${dia}/${mes}/${ano}T${horas}:${minutos}:${segundos}:11`;
    };

    const calcularDensidade = () => {
        const peso = parseFloat(material.peso_kg) || 0;
        const m3 = parseFloat(material.m3_pacote) || 0;
        if (peso === 0 || m3 === 0) return '0';
        const densidade = peso / m3;
        return densidade.toFixed(1);
    };

    const formatarDimensoes = () => {
        const comp = ((parseFloat(material.comprimento) || 0) / 1000).toFixed(2);
        const larg = ((parseFloat(material.largura) || 0) / 1000).toFixed(3);
        const bitola = parseFloat(material.bitola_mm) || 0;
        return `${comp} X ${larg} X ${bitola}MM`;
    };

    return (
        <div className="etiqueta-container" style={{ display: 'none' }}>
            <div className="etiqueta-content" style={{
                width: '100mm',
                height: '75mm',
                padding: '3mm',
                fontFamily: 'monospace',
                fontSize: '10pt',
                backgroundColor: 'white',
                color: 'black',
                display: 'flex',
                flexDirection: 'column'
            }}>
                {/* Código de Barras */}
                <div style={{ textAlign: 'center', marginBottom: '2mm' }}>
                    <svg ref={barcodeRef}></svg>
                </div>

                {/* Título */}
                <div style={{ 
                    textAlign: 'center', 
                    fontWeight: 'bold', 
                    fontSize: '11pt',
                    marginBottom: '2mm',
                    lineHeight: '1.2'
                }}>
                    COMPENSADO EXPORTAÇÃO {material.acabamento || 'C+/C'}
                </div>

                {/* Data */}
                <div style={{ 
                    textAlign: 'right', 
                    fontSize: '8pt',
                    marginBottom: '3mm'
                }}>
                    {formatarData()}
                </div>

                {/* Dados em duas colunas */}
                <div style={{ 
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '2mm',
                    fontSize: '10pt',
                    lineHeight: '1.4'
                }}>
                    <div>
                        <div><strong>Quantidade:</strong></div>
                        <div style={{ fontSize: '14pt', fontWeight: 'bold' }}>{material.chapas}</div>
                    </div>
                    <div>
                        <div><strong>Densidade:</strong></div>
                        <div style={{ fontSize: '14pt', fontWeight: 'bold' }}>{calcularDensidade()} Kg/M³</div>
                    </div>

                    <div>
                        <div><strong>Lote:</strong></div>
                        <div style={{ fontSize: '14pt', fontWeight: 'bold' }}>{material.lote || '---'}</div>
                    </div>
                    <div>
                        <div><strong>Qualidade:</strong></div>
                        <div style={{ fontSize: '11pt', fontWeight: 'bold' }}>{material.qualidade} - PLAUT</div>
                    </div>

                    <div style={{ gridColumn: 'span 2' }}>
                        <div><strong>Certificados:</strong></div>
                        <div style={{ fontSize: '12pt', fontWeight: 'bold' }}>
                            {material.certificados?.join(', ') || 'FSC, CE2+'}
                        </div>
                    </div>

                    <div>
                        <div><strong>Peso:</strong></div>
                        <div style={{ fontSize: '14pt', fontWeight: 'bold' }}>{(parseFloat(material.peso_kg) || 0).toFixed(3)} Kg</div>
                    </div>
                    <div>
                        <div><strong>Volume:</strong></div>
                        <div style={{ fontSize: '11pt', fontWeight: 'bold' }}>{(parseFloat(material.m3_pacote) || 0).toFixed(2)} M³</div>
                    </div>

                    <div style={{ gridColumn: 'span 2' }}>
                        <div><strong>Dimensões:</strong></div>
                        <div style={{ fontSize: '12pt', fontWeight: 'bold' }}>{formatarDimensoes()}</div>
                    </div>

                    <div>
                        <div><strong>Espécie:</strong></div>
                        <div style={{ fontSize: '14pt', fontWeight: 'bold' }}>Pinus</div>
                    </div>
                    <div>
                        <div><strong>P.O.:</strong></div>
                        <div style={{ fontSize: '14pt', fontWeight: 'bold' }}>{material.po || '---'}</div>
                    </div>
                </div>
            </div>

            <style>{`
                @media print {
                    @page {
                        size: 100mm 75mm;
                        margin: 0;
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