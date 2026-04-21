import React, { useRef, useState, useEffect } from 'react';
import { CheckCircle } from 'lucide-react';

export default function AssinaturaModal({ onConfirmar, onCancelar }) {
  const canvasRef = useRef(null);
  const [desenhando, setDesenhando] = useState(false);
  const [temAssinatura, setTemAssinatura] = useState(false);
  const [etapa, setEtapa] = useState('assinar');

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }, []);

  const getPos = (e, canvas) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const src = e.touches ? e.touches[0] : e;
    return {
      x: (src.clientX - rect.left) * scaleX,
      y: (src.clientY - rect.top) * scaleY,
    };
  };

  const iniciar = (e) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const pos = getPos(e, canvas);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    setDesenhando(true);
  };

  const desenhar = (e) => {
    if (!desenhando) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const pos = getPos(e, canvas);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    setTemAssinatura(true);
  };

  const parar = () => setDesenhando(false);

  const limpar = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setTemAssinatura(false);
  };

  const confirmar = async () => {
    setEtapa('carregando');
    const canvas = canvasRef.current;
    const assinaturaDataUrl = canvas.toDataURL('image/png');
    await new Promise(r => setTimeout(r, 1200));
    setEtapa('sucesso');
    await new Promise(r => setTimeout(r, 1000));
    onConfirmar(assinaturaDataUrl);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white p-6">
      {etapa === 'assinar' && (
        <div className="w-full max-w-4xl flex flex-col items-center gap-6">
          <h1 className="text-3xl font-bold text-slate-800 tracking-wide uppercase text-center">
            Assinatura do Responsável
          </h1>
          <p className="text-slate-500 text-base -mt-3">Marcelo — Responsável do Setor</p>

          <div className="w-full border-4 border-slate-400 rounded-2xl overflow-hidden bg-white shadow-xl">
            <canvas
              ref={canvasRef}
              width={1200}
              height={500}
              className="w-full touch-none cursor-crosshair block"
              style={{ height: '500px' }}
              onMouseDown={iniciar}
              onMouseMove={desenhar}
              onMouseUp={parar}
              onMouseLeave={parar}
              onTouchStart={iniciar}
              onTouchMove={desenhar}
              onTouchEnd={parar}
            />
          </div>

          <div className="flex gap-3 w-full">
            <button onClick={onCancelar}
              className="flex-1 py-4 rounded-xl border-2 border-slate-200 text-slate-600 font-medium hover:bg-slate-50 transition-colors text-lg">
              Cancelar
            </button>
            <button onClick={limpar}
              className="flex-1 py-4 rounded-xl border-2 border-slate-200 text-slate-600 font-medium hover:bg-slate-50 transition-colors text-lg">
              Limpar
            </button>
            <button onClick={confirmar} disabled={!temAssinatura}
              className={`flex-1 py-4 rounded-xl font-semibold text-white transition-colors text-lg ${
                temAssinatura ? 'bg-slate-900 hover:bg-slate-700' : 'bg-slate-300 cursor-not-allowed'
              }`}>
              Confirmar
            </button>
          </div>
        </div>
      )}

      {etapa === 'carregando' && (
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
          <p className="text-slate-600 font-medium">Finalizando folhas...</p>
        </div>
      )}

      {etapa === 'sucesso' && (
        <div className="flex flex-col items-center gap-4 animate-in fade-in zoom-in duration-300">
          <CheckCircle className="w-24 h-24 text-green-500" />
          <p className="text-xl font-semibold text-green-600">Folhas Finalizadas!</p>
        </div>
      )}
    </div>
  );
}