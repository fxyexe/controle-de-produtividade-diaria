import React, { useEffect, useRef, useState } from 'react';
import gerarPdfEtiquetas from '@/components/secador/gerarPdfEtiquetas';

export default function EtiquetaProducao({ dados, quantidade, onFim, onErro }) {
  const [url, setUrl] = useState('');
  const frameRef = useRef(null);
  const enviado = useRef(false);
  const callbacks = useRef({ onFim, onErro });
  callbacks.current = { onFim, onErro };

  useEffect(() => {
    let cancelado = false;
    let arquivoUrl;
    gerarPdfEtiquetas(dados, quantidade).then((arquivo) => {
      if (cancelado) return;
      arquivoUrl = URL.createObjectURL(arquivo);
      setUrl(arquivoUrl);
    }).catch((erro) => {
      if (!cancelado) callbacks.current.onErro?.(erro);
    });
    return () => {
      cancelado = true;
      if (arquivoUrl) URL.revokeObjectURL(arquivoUrl);
    };
  }, [dados, quantidade]);

  const imprimir = () => {
    if (enviado.current) return;
    enviado.current = true;
    try {
      frameRef.current.contentWindow.focus();
      frameRef.current.contentWindow.print();
      callbacks.current.onFim?.();
    } catch (erro) {
      callbacks.current.onErro?.(erro);
    }
  };

  // Mantém o PDF montado após o envio para não interromper a fila da impressora.
  return url ? <iframe ref={frameRef} src={url} onLoad={imprimir}
    title="Etiquetas do Secador 100x150 mm" aria-hidden="true" tabIndex={-1}
    style={{ position: 'fixed', left: '-10000px', top: 0, width: '100mm', height: '150mm', border: 0 }} /> : null;
}