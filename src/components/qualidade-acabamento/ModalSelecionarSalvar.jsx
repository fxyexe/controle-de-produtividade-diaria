import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { format } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { CheckCheck, Loader2 } from 'lucide-react';

const TIPOS = [
  { key: 'esquadrejadeira', label: 'Esquadrejadeira' },
  { key: 'lixadeira', label: 'Lixadeira' },
  { key: 'produto_acabado', label: 'Produto Acabado' },
  { key: 'formao', label: 'Formão' },
  { key: 'prensa', label: 'Prensa' },
];

const labelDoTipo = (tipo) => TIPOS.find(t => t.key === tipo)?.label || 'Folha';
const dataFmt = (data) => (data ? format(new Date(data + 'T12:00'), 'dd/MM/yyyy') : 'sem data');

// Lista as folhas ABERTAS de todos os tipos e fecha as selecionadas de uma vez.
// A data de abertura de cada folha é preservada na finalização.
export default function ModalSelecionarSalvar({ aberto, onFechar, onSalvar, salvando }) {
  const [folhas, setFolhas] = useState([]);
  const [selecionadas, setSelecionadas] = useState([]);
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    let cancelado = false;
    setCarregando(true);
    (async () => {
      try {
        const resposta = await base44.entities.FolhaQualidadeAcabamento.filter(
          { status: 'em_andamento' },
          '-data',
          500
        );
        const lista = Array.isArray(resposta) ? resposta : (resposta?.items || []);
        if (cancelado) return;
        setFolhas(lista);
        setSelecionadas(lista.map(f => f.id));
      } finally {
        if (!cancelado) setCarregando(false);
      }
    })();
    return () => { cancelado = true; };
  }, [aberto]);

  const alternar = (id) => {
    setSelecionadas(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const todasSelecionadas = folhas.length > 0 && selecionadas.length === folhas.length;

  return (
    <Dialog open={aberto} onOpenChange={(v) => { if (!v && !salvando) onFechar(); }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Selecionar e Salvar</DialogTitle>
          <DialogDescription>
            Escolha as folhas abertas que deseja fechar de uma só vez. Cada folha é fechada mantendo a data em que foi aberta.
          </DialogDescription>
        </DialogHeader>

        {carregando ? (
          <div className="flex items-center justify-center py-10 text-slate-500 text-sm gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Carregando folhas abertas...
          </div>
        ) : folhas.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Nenhuma folha aberta no momento.
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                <Checkbox
                  checked={todasSelecionadas}
                  onCheckedChange={() => setSelecionadas(todasSelecionadas ? [] : folhas.map(f => f.id))}
                />
                Selecionar todas ({folhas.length})
              </label>
              <span className="text-xs text-slate-500">{selecionadas.length} selecionada(s)</span>
            </div>

            <div className="max-h-[45vh] overflow-y-auto divide-y divide-slate-100">
              {folhas.map((f) => (
                <label key={f.id}
                  className="flex items-center gap-3 py-2 px-1 text-sm cursor-pointer hover:bg-slate-50 rounded">
                  <Checkbox
                    checked={selecionadas.includes(f.id)}
                    onCheckedChange={() => alternar(f.id)}
                  />
                  <span className="font-bold text-[10px] text-slate-400 w-16 shrink-0">{labelDoTipo(f.tipo)}</span>
                  <span className="text-slate-800 font-medium">{dataFmt(f.data)}</span>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${f.turno === 'noite' ? 'bg-slate-700 text-white' : 'bg-amber-400 text-amber-900'}`}>
                    {f.turno === 'noite' ? '🌙 Noite' : '☀️ Dia'}
                  </span>
                  <span className="text-xs text-slate-500 truncate flex-1">{f.responsavel || 'Sem responsável'}</span>
                </label>
              ))}
            </div>
          </>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onFechar} disabled={salvando}>Cancelar</Button>
          <Button
            onClick={() => onSalvar(folhas.filter(f => selecionadas.includes(f.id)))}
            disabled={salvando || selecionadas.length === 0 || carregando}
            className="bg-green-600 hover:bg-green-700"
          >
            {salvando ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <CheckCheck className="w-4 h-4 mr-1" />}
            {salvando ? 'Fechando...' : `Fechar ${selecionadas.length} folha(s)`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}