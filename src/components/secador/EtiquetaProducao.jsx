import React, { useEffect, useMemo, useRef } from 'react';

const LOGO = 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d5bf03adf_image.png';

// Etiqueta de produção 100x150 mm (Elgin L42 Pro Full).
// Cada etiqueta ocupa uma página exata: @page size 100mm 150mm, margem 0.
export default function EtiquetaProducao({ dados, quantidade, onFim }) {
  const agora = useMemo(() => new Date(), []);
  const data = agora.toLocaleDateString('pt-BR');
  const hora = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  const onFimRef = useRef(onFim);
  onFimRef.current = onFim;

  useEffect(() => {
    const t = setTimeout(() => window.print(), 350);
    const fechar = () => onFimRef.current && onFimRef.current();
    window.addEventListener('afterprint', fechar);
    return () => {
      clearTimeout(t);
      window.removeEventListener('afterprint', fechar);
    };
  }, []);

  const total = Math.max(1, Number(quantidade) || 1);

  return (
    <div className="etq-producao-root">
      <style>{`
        .etq-producao-root { display: none; }
        @media print {
          @page { size: 100mm 150mm; margin: 0; }
          html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
          body * { visibility: hidden !important; }
          .etq-producao-root, .etq-producao-root * { visibility: visible !important; }
          .etq-producao-root {
            display: block !important;
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
          }
          .etq-producao-pagina {
            width: 100mm;
            height: 150mm;
            page-break-after: always;
            break-after: page;
            overflow: hidden;
          }
          .etq-producao-pagina:last-child {
            page-break-after: auto;
            break-after: auto;
          }
        }
      `}</style>

      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className="etq-producao-pagina"
          style={{
            width: '100mm',
            height: '150mm',
            boxSizing: 'border-box',
            padding: '5mm',
            fontFamily: 'Arial, Helvetica, sans-serif',
            color: '#000',
            background: '#fff',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Cabeçalho */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '2px solid #000', paddingBottom: '2mm' }}>
            <img src={LOGO} alt="Brasnile" style={{ height: '11mm', objectFit: 'contain' }} />
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '9pt', fontWeight: 'bold', letterSpacing: '0.5px' }}>BRASNILE</div>
              <div style={{ fontSize: '7pt' }}>SECADOR {dados?.secador || '—'}</div>
            </div>
          </div>

          {/* Produto */}
          <div style={{ textAlign: 'center', marginTop: '6mm' }}>
            <div style={{ fontSize: '8pt', letterSpacing: '1px' }}>PRODUTO</div>
            <div style={{ fontSize: '26pt', fontWeight: 'bold', lineHeight: 1.05 }}>{dados?.produto || '—'}</div>
          </div>

          {/* Qualidade */}
          {dados?.qualidade && (
            <div style={{ marginTop: '5mm', border: '2px solid #000', padding: '2mm 3mm', textAlign: 'center' }}>
              <div style={{ fontSize: '8pt', letterSpacing: '1px' }}>QUALIDADE</div>
              <div style={{ fontSize: '18pt', fontWeight: 'bold' }}>{dados.qualidade}</div>
            </div>
          )}

          {/* Medida e espessura */}
          <div style={{ marginTop: '5mm', display: 'grid', gridTemplateColumns: '1.25fr 1fr', gap: '3mm' }}>
            <div style={{ border: '2px solid #000', padding: '2mm 3mm', textAlign: 'center' }}>
              <div style={{ fontSize: '8pt', letterSpacing: '1px' }}>MEDIDA</div>
              <div style={{ fontSize: '15pt', fontWeight: 'bold' }}>{dados?.medida || '—'}</div>
            </div>
            <div style={{ border: '2px solid #000', padding: '2mm 3mm', textAlign: 'center' }}>
              <div style={{ fontSize: '8pt', letterSpacing: '1px' }}>ESPESSURA</div>
              <div style={{ fontSize: '15pt', fontWeight: 'bold' }}>{dados?.espessura ? `${dados.espessura} mm` : '—'}</div>
            </div>
          </div>

          {/* Rodapé */}
          <div style={{ marginTop: 'auto', borderTop: '2px solid #000', paddingTop: '2mm', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div>
              <div style={{ fontSize: '8pt' }}>TURNO: <strong>{dados?.turno || '—'}</strong></div>
              <div style={{ fontSize: '8pt' }}>{data} — {hora}</div>
            </div>
            <div style={{ fontSize: '8pt', fontWeight: 'bold' }}>{i + 1}/{total}</div>
          </div>
        </div>
      ))}
    </div>
  );
}