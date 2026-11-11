import React, { useState, useEffect } from 'react';
import { Printer, Minus, Plus, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

const ATALHOS = [1, 2, 5, 10];

export default function ModalImprimirEtiquetas({ aberto, onFechar, onImprimir, resumo, imprimindo = false, erro = '' }) {
  const [qtd, setQtd] = useState(1);
  const [qtdTexto, setQtdTexto] = useState('1');

  useEffect(() => {
    if (aberto) {
      setQtd(1);
      setQtdTexto('1');
    }
  }, [aberto]);

  const alterar = (valor) => {
    const n = Math.min(999, Math.max(1, Number(valor) || 1));
    setQtd(n);
    setQtdTexto(String(n));
  };

  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && !imprimindo && onFechar()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Printer className="w-5 h-5" /> Imprimir Etiquetas
          </DialogTitle>
          <DialogDescription>
            Etiqueta em pé, com 100 mm de largura × 150 mm de altura. Em Escala, selecione Ajustar à área imprimível ou Ajustar ao papel para evitar cortes. Se o papel aparecer como USER, confira nas preferências da Elgin se esse formato tem largura de 100 mm e altura de 150 mm: o nome USER sozinho não informa as medidas. O aplicativo não consegue alterar essa configuração da impressora.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm">
          <div className="font-bold text-slate-800">{resumo?.produto}</div>
          <div className="text-slate-600 text-xs mt-0.5">
            {[resumo?.qualidade, resumo?.medida, resumo?.espessura ? `${resumo.espessura} mm` : null]
              .filter(Boolean)
              .join(' • ')}
          </div>
        </div>

        <fieldset disabled={imprimindo}>
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
            Quantidade de etiquetas
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => alterar(qtd - 1)}
              className="w-12 h-12 rounded-xl border-2 border-slate-300 bg-white text-slate-700 flex items-center justify-center hover:bg-slate-100 active:scale-95 transition"
            >
              <Minus className="w-5 h-5" />
            </button>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={999}
              value={qtdTexto}
              onChange={(e) => {
                setQtdTexto(e.target.value);
                const n = Number(e.target.value);
                if (n >= 1) setQtd(Math.min(999, Math.floor(n)));
              }}
              onBlur={() => {
                if (qtdTexto === '' || Number(qtdTexto) < 1) alterar(1);
              }}
              className="flex-1 h-12 text-center text-2xl font-bold rounded-xl border-2 border-slate-300 bg-white text-slate-800 focus:outline-none focus:border-slate-800"
            />
            <button
              onClick={() => alterar(qtd + 1)}
              className="w-12 h-12 rounded-xl border-2 border-slate-300 bg-white text-slate-700 flex items-center justify-center hover:bg-slate-100 active:scale-95 transition"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
          <div className="flex gap-2 mt-2">
            {ATALHOS.map((n) => (
              <button
                key={n}
                onClick={() => alterar(n)}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold border transition ${
                  qtd === n
                    ? 'bg-slate-800 text-white border-slate-800'
                    : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </fieldset>

        {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
        <Button disabled={imprimindo} onClick={() => onImprimir(qtd)} className="w-full h-12 bg-slate-800 hover:bg-slate-900 text-white font-semibold text-base">
          {imprimindo ? <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Preparando etiquetas...</> : <><Printer className="w-5 h-5 mr-2" /> Imprimir {qtd} {qtd === 1 ? 'etiqueta' : 'etiquetas'}</>}
        </Button>
      </DialogContent>
    </Dialog>
  );
}