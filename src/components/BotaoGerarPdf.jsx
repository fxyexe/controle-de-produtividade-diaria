import React, { useState } from 'react';
import { FileDown, Loader2 } from 'lucide-react';
import { gerarPdfFolhas } from '@/lib/gerarPdfFolha';

export default function BotaoGerarPdf({ targetRef, fileName = 'folha.pdf' }) {
  const [gerando, setGerando] = useState(false);

  const onClick = async () => {
    if (!targetRef?.current || gerando) return;
    setGerando(true);
    try {
      await gerarPdfFolhas(targetRef.current, fileName);
    } catch (e) {
      console.error('Erro ao gerar PDF:', e);
    } finally {
      setGerando(false);
    }
  };

  return (
    <button
      onClick={onClick}
      disabled={gerando}
      style={{ minHeight: 'unset', minWidth: 'unset' }}
      className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 rounded-lg text-xs text-white font-semibold transition-colors h-8 disabled:opacity-60"
    >
      {gerando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
      {gerando ? 'Gerando...' : 'Gerar PDF'}
    </button>
  );
}