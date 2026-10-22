import React, { useRef, useState } from 'react';
import { CheckCircle, Loader2 } from 'lucide-react';
import AssinaturaCanvas from '@/components/qualidade-acabamento/AssinaturaCanvas';

export default function AssinaturaModal({ onConfirmar, onCancelar, onConcluido }) {
  const canvasRef = useRef(null);
  const enviandoRef = useRef(false);
  const [temAssinatura, setTemAssinatura] = useState(false);
  const [etapa, setEtapa] = useState('assinar');
  const [erro, setErro] = useState('');
  const limpar = () => {
    const canvas = canvasRef.current, ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setTemAssinatura(false);
    setErro('');
  };
  const confirmar = async () => {
    if (!temAssinatura || enviandoRef.current) return;
    enviandoRef.current = true;
    setErro('');
    setEtapa('carregando');
    try {
      await onConfirmar(canvasRef.current.toDataURL('image/png'));
      setEtapa('sucesso');
      if (onConcluido) { await new Promise(r => setTimeout(r, 700)); onConcluido(); }
    } catch (e) {
      setErro(e?.response?.data?.error || e?.message || 'Não foi possível finalizar. Tente novamente.');
      setEtapa('assinar');
    } finally { enviandoRef.current = false; }
  };
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-background p-4" aria-busy={etapa === 'carregando'}>
      <div className={etapa === 'assinar' ? 'w-full max-w-4xl flex flex-col items-center gap-4 max-h-screen' : 'hidden'}>
        <h1 className="text-2xl font-bold text-foreground tracking-wide uppercase text-center shrink-0">Assinatura do Responsável</h1>
        <div className="w-full border-4 border-border rounded-2xl overflow-hidden bg-card shadow-xl flex-1 min-h-0"><AssinaturaCanvas canvasRef={canvasRef} onAssinatura={() => setTemAssinatura(true)} /></div>
        {erro && <p role="alert" className="w-full text-destructive bg-destructive/10 border border-destructive rounded-lg p-3 text-sm">A folha não foi finalizada: {erro}</p>}
        <div className="flex gap-3 w-full shrink-0">
          <button type="button" onClick={onCancelar} className="flex-1 py-4 rounded-xl border-2 border-border text-muted-foreground text-lg">Cancelar</button>
          <button type="button" onClick={limpar} className="flex-1 py-4 rounded-xl border-2 border-border text-muted-foreground text-lg">Limpar</button>
          <button type="button" onClick={confirmar} disabled={!temAssinatura} className="flex-1 py-4 rounded-xl bg-primary text-primary-foreground font-semibold text-lg disabled:opacity-40">Confirmar</button>
        </div>
      </div>
      {etapa === 'carregando' && <div className="flex flex-col items-center gap-4"><Loader2 className="w-16 h-16 animate-spin text-primary" /><p className="text-muted-foreground font-medium">Salvando assinatura e finalizando folha...</p></div>}
      {etapa === 'sucesso' && <div className="flex flex-col items-center gap-4"><CheckCircle className="w-24 h-24 text-primary" /><p className="text-xl font-semibold text-foreground">Folha Finalizada!</p></div>}
    </div>
  );
}