import React, { useEffect, useRef } from 'react';

export default function AssinaturaCanvas({ canvasRef, onAssinatura }) {
  const desenhando = useRef(false);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }, [canvasRef]);
  const posicao = e => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return [(e.clientX - rect.left) * canvas.width / rect.width, (e.clientY - rect.top) * canvas.height / rect.height];
  };
  const iniciar = e => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const ctx = canvasRef.current.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(...posicao(e));
    desenhando.current = true;
  };
  const desenhar = e => {
    if (!desenhando.current) return;
    const ctx = canvasRef.current.getContext('2d');
    ctx.lineTo(...posicao(e));
    ctx.stroke();
    onAssinatura();
  };
  return <canvas ref={canvasRef} width={1200} height={500} aria-label="Desenhe a assinatura do responsável"
    className="w-full h-full touch-none cursor-crosshair block"
    onPointerDown={iniciar} onPointerMove={desenhar}
    onPointerUp={() => { desenhando.current = false; }} onPointerCancel={() => { desenhando.current = false; }} />;
}