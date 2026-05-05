import React, { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';

export default function EtiquetaSecador({ item, folha, onClose }) {
  const barcodeRef = useRef(null);

  const codigoBarras = item.codigo_barras || `20${Math.floor(Math.random() * 99999999999).toString().padStart(11, '0')}`;
  const dataStr = folha?.data ? new Date(folha.data + 'T12:00').toLocaleDateString('pt-BR') : '';
  const ano = folha?.data ? folha.data.split('-')[0] : new Date().getFullYear();
  const hora = item.hora || new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  useEffect(() => {
    if (barcodeRef.current) {
      try {
        JsBarcode(barcodeRef.current, codigoBarras, {
          format: 'EAN13',
          width: 2,
          height: 40,
          displayValue: true,
          fontSize: 10,
          margin: 2,
        });
      } catch (e) {
        // fallback se código inválido
        JsBarcode(barcodeRef.current, '2000900000000', {
          format: 'EAN13', width: 2, height: 40, displayValue: true, fontSize: 10, margin: 2,
        });
      }
    }
  }, [codigoBarras]);

  useEffect(() => {
    const timer = setTimeout(() => {
      window.print();
      if (onClose) onClose();
    }, 300);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="etiqueta-secador-print" style={{
      position: 'fixed', top: 0, left: 0, zIndex: 9999,
      width: '100vw', height: '100vh', background: 'white',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <style>{`
        @media print {
          @page { size: 100mm 150mm; margin: 0; }
          body * { visibility: hidden !important; }
          .etiqueta-secador-print, .etiqueta-secador-print * { visibility: visible !important; }
          .etiqueta-secador-print { position: fixed !important; top: 0 !important; left: 0 !important; width: 100mm !important; height: 150mm !important; }
        }
      `}</style>
      <div style={{
        width: '100mm', height: '150mm', border: '1px solid #000',
        padding: '4mm', fontFamily: 'Arial, sans-serif', fontSize: '8pt',
        display: 'flex', flexDirection: 'column', gap: '1mm', boxSizing: 'border-box',
        background: 'white',
      }}>
        {/* Logo + Título */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #000', paddingBottom: '2mm' }}>
          <img
            src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d5bf03adf_image.png"
            alt="Brasnile" style={{ height: '10mm', objectFit: 'contain' }}
          />
          <div style={{ textAlign: 'center', flex: 1 }}>
            <div style={{ fontWeight: 'bold', fontSize: '9pt' }}>CONTROLE DE ESTOQUE</div>
            <div style={{ fontSize: '7pt', color: '#555' }}>Secador: {folha?.secador} | Equipe: {folha?.equipe}</div>
          </div>
          <div style={{ textAlign: 'right', fontSize: '7pt' }}>
            <div>{dataStr}</div>
            <div>Ano: {ano}</div>
          </div>
        </div>

        {/* Tipo Material / Madeira */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1mm' }}>
          <div style={{ border: '1px solid #ccc', padding: '1mm 2mm' }}>
            <div style={{ fontSize: '6pt', color: '#888' }}>TIPO MATERIAL</div>
            <div style={{ fontWeight: 'bold' }}>{item.especie || '—'}</div>
          </div>
          <div style={{ border: '1px solid #ccc', padding: '1mm 2mm' }}>
            <div style={{ fontSize: '6pt', color: '#888' }}>MADEIRA / MATERIAL</div>
            <div style={{ fontWeight: 'bold', fontSize: '7pt' }}>{item.material || '—'}</div>
          </div>
        </div>

        {/* Qualidade */}
        <div style={{ border: '1px solid #ccc', padding: '1mm 2mm' }}>
          <div style={{ fontSize: '6pt', color: '#888' }}>QUALIDADE</div>
          <div style={{ fontWeight: 'bold' }}>Secagem Industrial</div>
        </div>

        {/* Medidas */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1mm' }}>
          <div style={{ border: '1px solid #ccc', padding: '1mm 2mm', textAlign: 'center' }}>
            <div style={{ fontSize: '6pt', color: '#888' }}>COMP (cm)</div>
            <div style={{ fontWeight: 'bold', fontSize: '10pt' }}>{item.comprimento || '—'}</div>
          </div>
          <div style={{ border: '1px solid #ccc', padding: '1mm 2mm', textAlign: 'center' }}>
            <div style={{ fontSize: '6pt', color: '#888' }}>LARG (cm)</div>
            <div style={{ fontWeight: 'bold', fontSize: '10pt' }}>{item.largura || '—'}</div>
          </div>
          <div style={{ border: '1px solid #ccc', padding: '1mm 2mm', textAlign: 'center' }}>
            <div style={{ fontSize: '6pt', color: '#888' }}>ESP (mm)</div>
            <div style={{ fontWeight: 'bold', fontSize: '10pt' }}>{item.espessura || '—'}</div>
          </div>
        </div>

        {/* M3 / QTD / Hora / Operador */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '1mm' }}>
          <div style={{ border: '1px solid #ccc', padding: '1mm 2mm', textAlign: 'center' }}>
            <div style={{ fontSize: '6pt', color: '#888' }}>M³</div>
            <div style={{ fontWeight: 'bold' }}>{item.m3 != null ? Number(item.m3).toFixed(4) : '—'}</div>
          </div>
          <div style={{ border: '1px solid #ccc', padding: '1mm 2mm', textAlign: 'center' }}>
            <div style={{ fontSize: '6pt', color: '#888' }}>QTD/ALT</div>
            <div style={{ fontWeight: 'bold' }}>{item.num_folhas_altura || '—'}</div>
          </div>
          <div style={{ border: '1px solid #ccc', padding: '1mm 2mm', textAlign: 'center' }}>
            <div style={{ fontSize: '6pt', color: '#888' }}>HORA</div>
            <div style={{ fontWeight: 'bold' }}>{hora}</div>
          </div>
          <div style={{ border: '1px solid #ccc', padding: '1mm 2mm', textAlign: 'center' }}>
            <div style={{ fontSize: '6pt', color: '#888' }}>UMID %</div>
            <div style={{ fontWeight: 'bold' }}>{item.umidade != null ? `${item.umidade}%` : '—'}</div>
          </div>
        </div>

        {/* Operador */}
        <div style={{ border: '1px solid #ccc', padding: '1mm 2mm' }}>
          <div style={{ fontSize: '6pt', color: '#888' }}>OPERADOR</div>
          <div style={{ fontWeight: 'bold' }}>{folha?.operador || '—'}</div>
        </div>

        {/* Código de barras */}
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'auto', paddingTop: '2mm' }}>
          <svg ref={barcodeRef}></svg>
        </div>
      </div>
    </div>
  );
}