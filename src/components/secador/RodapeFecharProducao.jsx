import React, { useState } from 'react';
import { CheckCircle2, Lock } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatarM3 } from '@/components/secador/etiquetaDados';

export default function RodapeFecharProducao({ total, fechada, salvando, erro, motivo, onFechar, onNovaFolha }) {
  const [confirmar, setConfirmar] = useState(false);

  if (fechada) {
    return (
      <div className="border-t-2 border-black bg-green-50 px-4 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="w-9 h-9 text-green-600 shrink-0" />
          <div>
            <div className="font-bold text-green-800">PRODUÇÃO FECHADA</div>
            <div className="text-xs text-green-700">
              {motivo === 'automatico'
                ? 'Fechada automaticamente no fim do turno.'
                : motivo === 'troca_equipe'
                  ? 'Fechada ao trocar de equipe.'
                  : 'Fechada pelo operador.'}{' '}
              Total {formatarM3(total)} M³ — salva no Arquivo Morto.
            </div>
          </div>
        </div>
        <button
          onClick={onNovaFolha}
          className="h-12 px-6 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold"
        >
          Nova folha
        </button>
      </div>
    );
  }

  return (
    <div className="border-t-2 border-black bg-slate-50 px-4 py-4 flex flex-wrap items-center justify-end gap-3">
      {erro && <span className="text-sm font-semibold text-red-600">{erro}</span>}
      <button
        onClick={() => setConfirmar(true)}
        disabled={salvando}
        className="h-14 px-8 rounded-xl bg-red-600 hover:bg-red-700 text-white text-lg font-bold shadow-md flex items-center gap-2 disabled:opacity-60"
      >
        <Lock className="w-5 h-5" /> {salvando ? 'Fechando...' : 'Fechar Produção'}
      </button>

      <Dialog open={confirmar} onOpenChange={setConfirmar}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Fechar produção?</DialogTitle>
            <DialogDescription>
              A folha será finalizada com todas as informações e enviada ao Arquivo Morto. Não será possível editar depois.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button
              onClick={() => setConfirmar(false)}
              className="h-11 px-5 rounded-xl border-2 border-slate-300 text-slate-700 font-semibold"
            >
              Cancelar
            </button>
            <button
              onClick={() => { setConfirmar(false); onFechar(); }}
              className="h-11 px-5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold"
            >
              Fechar produção
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}