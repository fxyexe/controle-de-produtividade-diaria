import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Loader2, EyeOff, Eye, FileText, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

export default function ModalOcultarFolhas({ aberto, onFechar, tipoInfo, folhaAtualId, onFolhaOculta }) {
  const queryClient = useQueryClient();
  const [folhas, setFolhas] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [atualizandoId, setAtualizandoId] = useState(null);

  const carregar = async () => {
    if (!tipoInfo) return;
    setCarregando(true);
    try {
      const resposta = await base44.entities.FolhaQualidadeAcabamento.filter(
        { tipo: tipoInfo.key },
        '-created_date',
        2000
      );
      setFolhas(Array.isArray(resposta) ? resposta : (resposta?.items || []));
    } catch (e) {
      toast.error('Erro ao carregar folhas: ' + (e?.message || String(e)));
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    if (aberto) carregar();
  }, [aberto, tipoInfo?.key]);

  const alternar = async (folha) => {
    setAtualizandoId(folha.id);
    try {
      const novoValor = !folha.oculta;
      await base44.entities.FolhaQualidadeAcabamento.update(folha.id, {
        oculta: novoValor,
        oculta_por: novoValor ? 'Administrador' : '',
      });
      setFolhas(prev => prev.map(f => f.id === folha.id ? { ...f, oculta: novoValor } : f));
      queryClient.invalidateQueries({ queryKey: ['qualidade-acabamento'] });
      queryClient.invalidateQueries({ queryKey: ['qualidade-acabamento-arquivo'] });
      if (novoValor) {
        toast.success('Folha oculta. Apenas você pode vê-la.');
        if (folha.id === folhaAtualId && onFolhaOculta) onFolhaOculta(folha.id);
      } else {
        toast.success('Folha reexibida para todos.');
      }
    } catch (e) {
      toast.error('Erro ao ocultar: ' + (e?.message || String(e)));
    } finally {
      setAtualizandoId(null);
    }
  };

  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && onFechar()}>
      <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Selecionar Folhas para Ocultar</DialogTitle>
          <DialogDescription>
            {tipoInfo?.codigo} — {tipoInfo?.label}. Folhas ocultadas ficam invisíveis para todos, exceto você.
          </DialogDescription>
        </DialogHeader>

        {carregando ? (
          <div className="py-10 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" /> Carregando folhas...
          </div>
        ) : folhas.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">
            Nenhuma folha encontrada para este tipo.
          </div>
        ) : (
          <div className="space-y-1.5 pb-2">
            {folhas.map((f) => (
              <div key={f.id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white">
                <div className="flex items-center gap-2 min-w-0">
                  {f.status === 'finalizada'
                    ? <CheckCircle className="w-4 h-4 text-green-600 shrink-0" />
                    : <FileText className="w-4 h-4 text-blue-600 shrink-0" />}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800">
                      {f.data ? format(new Date(f.data + 'T12:00'), 'dd/MM/yyyy', { locale: ptBR }) : 'Sem data'}
                      <span className="ml-1 text-xs">{f.turno === 'noite' ? '🌙 Noite' : '☀️ Dia'}</span>
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {f.responsavel || 'Sem responsável'} · {f.status === 'finalizada' ? 'Finalizada' : 'Em andamento'}
                      {f.oculta && <span className="ml-1 font-semibold text-purple-700">· Oculta</span>}
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={atualizandoId === f.id}
                  onClick={() => alternar(f)}
                  className={`h-8 shrink-0 text-xs ${f.oculta
                    ? 'border-emerald-300 text-emerald-700 hover:bg-emerald-50'
                    : 'border-purple-300 text-purple-700 hover:bg-purple-50'}`}
                >
                  {atualizandoId === f.id
                    ? <Loader2 className="w-3 h-3 animate-spin" />
                    : f.oculta ? <Eye className="w-3 h-3 mr-1" /> : <EyeOff className="w-3 h-3 mr-1" />}
                  {f.oculta ? 'Reexibir' : 'Ocultar'}
                </Button>
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-end">
          <Button variant="outline" onClick={onFechar} className="text-xs h-8">Fechar</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}