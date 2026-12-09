import React, { useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { PenTool, Loader2, CheckCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import AssinaturaCanvas from '@/components/qualidade-acabamento/AssinaturaCanvas';

// Cadastro da assinatura padrão do Acabamento — exclusivo do IT Developer.
export default function AssinaturaPadraoBotao({ loginUsuarioId }) {
  const [aberto, setAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [temAssinatura, setTemAssinatura] = useState(false);
  const [erro, setErro] = useState('');
  const canvasRef = useRef(null);
  const queryClient = useQueryClient();

  const { data: configs = [] } = useQuery({
    queryKey: ['config-sistema'],
    queryFn: () => base44.entities.ConfigSistema.list(),
  });
  const cadastrada = !!configs?.[0]?.assinatura_padrao_cadastrada;

  const abrir = () => {
    setErro('');
    setTemAssinatura(false);
    setAberto(true);
  };

  const salvar = async () => {
    if (!temAssinatura || salvando) return;
    setSalvando(true);
    setErro('');
    try {
      const res = await base44.functions.invoke('assinaturaPadraoAcabamento', {
        acao: 'salvar',
        loginUsuarioId,
        assinaturaDataUrl: canvasRef.current.toDataURL('image/png'),
      });
      if (!res?.data?.success) throw new Error(res?.data?.error || 'A assinatura não foi salva.');
      queryClient.invalidateQueries({ queryKey: ['config-sistema'] });
      toast.success('Assinatura padrão salva!');
      setAberto(false);
    } catch (e) {
      setErro(e?.response?.data?.error || e?.message || 'Não foi possível salvar a assinatura padrão.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <>
      <button onClick={abrir}
        className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
          cadastrada
            ? 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100'
            : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
        }`}>
        {cadastrada ? <CheckCircle className="w-3.5 h-3.5" /> : <PenTool className="w-3.5 h-3.5" />}
        {cadastrada ? 'Assinatura padrão cadastrada' : 'Cadastrar assinatura padrão'}
      </button>

      <Dialog open={aberto} onOpenChange={(v) => { if (!v && !salvando) setAberto(false); }}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Assinatura padrão do Acabamento</DialogTitle>
            <DialogDescription>
              Assine abaixo. Esta assinatura fica salva e só o IT Developer pode usá-la ao finalizar ou assinar folhas.
            </DialogDescription>
          </DialogHeader>

          <div className="border-4 border-border rounded-xl overflow-hidden bg-white h-56">
            <AssinaturaCanvas canvasRef={canvasRef} onAssinatura={() => setTemAssinatura(true)} />
          </div>

          {erro && (
            <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-300 rounded-lg p-2">{erro}</p>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setAberto(false)} disabled={salvando}>Cancelar</Button>
            <Button onClick={salvar} disabled={!temAssinatura || salvando} className="bg-slate-900 hover:bg-slate-800">
              {salvando && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
              Salvar assinatura padrão
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}