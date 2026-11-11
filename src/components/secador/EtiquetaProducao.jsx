import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const LOGO = 'https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/6932e02052a59cfe50d4ca00/d5bf03adf_image.png';

function etiqueta(dados, indice, total, data, hora) {
  return (
    <div className="etq" key={indice}>
      <div className="etq-topo">
        <img src={LOGO} alt="Brasnile" />
        <div className="etq-marca">
          <div className="etq-marca-nome">BRASNILE</div>
          <div className="etq-marca-sub">SECADOR {dados?.secador || '—'}</div>
        </div>
      </div>

      <div className="etq-produto">
        <div className="etq-rotulo">PRODUTO</div>
        <div className="etq-produto-nome">{dados?.produto || '—'}</div>
      </div>

      {dados?.qualidade ? (
        <div className="etq-caixa">
          <div className="etq-rotulo">QUALIDADE</div>
          <div className="etq-valor">{dados.qualidade}</div>
        </div>
      ) : null}

      <div className="etq-dupla">
        <div className="etq-caixa etq-flex">
          <div className="etq-rotulo">MEDIDA</div>
          <div className="etq-valor">{dados?.medida || '—'}</div>
        </div>
        <div className="etq-caixa etq-flex-1">
          <div className="etq-rotulo">ESPESSURA</div>
          <div className="etq-valor">{dados?.espessura ? `${dados.espessura} mm` : '—'}</div>
        </div>
      </div>

      <div className="etq-rodape">
        <div>
          <div>TURNO: <strong>{dados?.turno || '—'}</strong></div>
          <div>{data} — {hora}</div>
        </div>
        <div className="etq-seq">{indice}/{total}</div>
      </div>
    </div>
  );
}

const ESTILOS = `
@page { size: 100mm 150mm; margin: 0; }

#etq-print-root { display: none; }

#etq-print-root .etq {
  width: 100mm;
  height: 150mm;
  padding: 5mm;
  box-sizing: border-box;
  font-family: Arial, Helvetica, sans-serif;
  color: #000;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  page-break-after: always;
  break-after: page;
}
#etq-print-root .etq:last-of-type { page-break-after: auto; break-after: auto; }

#etq-print-root .etq-topo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 2px solid #000;
  padding-bottom: 2mm;
}
#etq-print-root .etq-topo img { height: 11mm; max-width: 40mm; object-fit: contain; }
#etq-print-root .etq-marca { text-align: right; }
#etq-print-root .etq-marca-nome { font-size: 9pt; font-weight: bold; letter-spacing: 0.5px; }
#etq-print-root .etq-marca-sub { font-size: 7pt; }

#etq-print-root .etq-produto { text-align: center; margin-top: 6mm; }
#etq-print-root .etq-rotulo { font-size: 8pt; letter-spacing: 1px; }
#etq-print-root .etq-produto-nome { font-size: 26pt; font-weight: bold; line-height: 1.05; }

#etq-print-root .etq-caixa { border: 2px solid #000; padding: 2mm 3mm; text-align: center; margin-top: 5mm; }
#etq-print-root .etq-valor { font-size: 15pt; font-weight: bold; }
#etq-print-root .etq-dupla { display: flex; gap: 3mm; }
#etq-print-root .etq-flex { flex: 1.25; }
#etq-print-root .etq-flex-1 { flex: 1; }

#etq-print-root .etq-rodape {
  margin-top: auto;
  border-top: 2px solid #000;
  padding-top: 2mm;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  font-size: 8pt;
}
#etq-print-root .etq-seq { font-weight: bold; }

@media print {
  html, body {
    margin: 0 !important;
    padding: 0 !important;
    height: auto !important;
    overflow: visible !important;
    background: #fff !important;
  }
  body > *:not(#etq-print-root) { display: none !important; }
  #etq-print-root { display: block !important; }
}
`;

// Impressão igual à do módulo de Acabamento: window.print() da própria página,
// mas com uma camada isolada no body contendo APENAS as etiquetas, para o
// spooler receber somente elas, no tamanho de 100x150 mm.
export default function EtiquetaProducao({ dados, quantidade, onFim }) {
  const [host, setHost] = useState(null);
  const onFimRef = useRef(onFim);
  onFimRef.current = onFim;
  const jaImprimiu = useRef(false);

  useEffect(() => {
    const el = document.createElement('div');
    el.id = 'etq-print-root';
    document.body.appendChild(el);
    setHost(el);
    return () => {
      if (el.parentNode) el.parentNode.removeChild(el);
    };
  }, []);

  useEffect(() => {
    if (!host) return;

    const finalizar = () => {
      if (onFimRef.current) onFimRef.current();
    };
    window.addEventListener('afterprint', finalizar);

    let cancelado = false;
    const esperarImagem = () => {
      const img = host.querySelector('img');
      const agendar = (atraso) => {
        if (cancelado) return;
        setTimeout(() => {
          if (cancelado || jaImprimiu.current) return;
          jaImprimiu.current = true;
          window.print();
        }, atraso);
      };
      if (img && !img.complete) {
        img.onload = () => agendar(200);
        img.onerror = () => agendar(200);
        setTimeout(() => agendar(0), 1500);
      } else {
        agendar(300);
      }
    };
    esperarImagem();

    return () => {
      cancelado = true;
      window.removeEventListener('afterprint', finalizar);
    };
  }, [host]);

  if (!host) return null;

  const total = Math.max(1, Math.floor(Number(quantidade) || 1));
  const agora = new Date();
  const data = agora.toLocaleDateString('pt-BR');
  const hora = agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  return createPortal(
    <>
      <style>{ESTILOS}</style>
      {Array.from({ length: total }).map((_, i) => etiqueta(dados, i + 1, total, data, hora))}
    </>,
    host
  );
}