import React, { useEffect, useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { PenTool, Loader2, CheckCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import AssinaturaCanvas from '@/components/qualidade-acabamento/AssinaturaCanvas';

// Assinatura padrão do Acabamento — exclusiva do IT Developer.
// Permite ver a assinatura salva e trocá-la por uma nova.
export default function AssinaturaPadraoBotao({ loginUsuarioId, className }) {
  const [aberto, setAberto] = useState(false);
  const [modo, setModo] = useState('ver'); // 'ver' | 'assinar'
  const [preview, setPreview] = useState('');
  const [carregandoPreview, setCarregandoPreview] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [temAssinatura, setTemAssinatura] = useState(false);
  const [erro, setErro] = useState('');
  const canvasRef = useRef(null);
  const queryClient = useQueryClient();

  const { data: configs = [] } = useQuery({
    queryKey: ['config-sistema'],
    queryFn: () => base44.entities.ConfigSistema.list(),
  });
  // Pode haver mais de um registro de configuração: vale o que tem a assinatura salva
  const configAssinatura = configs.find((c) => c.assinatura_padrao_url) || configs[0];
  const cadastrada = !!configAssinatura?.assinatura_padrao_url;

  // Visualização: o arquivo é privado, então o link assinado vem do servidor
  useEffect(() => {
    if (!aberto || modo !== 'ver' || !cadastrada) {
      setPreview('');
      return;
    }
    let ativo = true;
    setCarregandoPreview(true);
    setErro('');
    base44.functions.invoke('assinaturaArquivo', { entidade: 'padrao' })
      .then((res) => { if (ativo) setPreview(res?.data?.url || ''); })
      .catch(() => { if (ativo) setErro('Não foi possível abrir a assinatura salva.'); })
      .finally(() => { if (ativo) setCarregandoPreview(false); });
    return () => { ativo = false; };
  }, [aberto, modo, cadastrada]);

  const abrir = () => {
    setErro('');
    setTemAssinatura(false);
    setModo(cadastrada ? 'ver' : 'assinar');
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
      setTemAssinatura(false);
      setModo('ver');
    } catch (e) {
      setErro(e?.response?.data?.error || e?.message || 'Não foi possível salvar a assinatura padrão.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <>
      <button onClick={abrir}
        className={`flex items-center gap-1 rounded-lg font-medium border transition-colors ${
          className || 'px-2.5 py-1 text-xs'
        } ${
          cadastrada
            ? 'bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100'
            : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
        }`}>
        {cadastrada ? <CheckCircle className="w-4 h-4" /> : <PenTool className="w-4 h-4" />}
        {cadastrada ? 'Assinatura padrão' : 'Cadastrar assinatura padrão'}
      </button>

      <Dialog open={aberto} onOpenChange={(v) => { if (!v && !salvando) setAberto(false); }}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Assinatura padrão do Acabamento</DialogTitle>
            <DialogDescription>
              Esta assinatura fica salva e só o IT Developer pode usá-la ao finalizar ou assinar folhas.
            </DialogDescription>
          </DialogHeader>

          {modo === 'ver' ? (
            <div className="space-y-3">
              <div className="border-4 border-border rounded-xl bg-white h-56 flex items-center justify-center overflow-hidden">
                {carregandoPreview ? (
                  <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                ) : preview ? (
                  <img src={preview} alt="Assinatura padrão cadastrada" className="max-h-full max-w-full object-contain" />
                ) : (
                  <p className="text-sm text-slate-500">Nenhuma assinatura cadastrada.</p>
                )}
              </div>
              {erro && (
                <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-300 rounded-lg p-2">{erro}</p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="border-4 border-border rounded-xl overflow-hidden bg-white h-56">
                <AssinaturaCanvas canvasRef={canvasRef} onAssinatura={() => setTemAssinatura(true)} />
              </div>
              {erro && (
                <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-300 rounded-lg p-2">{erro}</p>
              )}
            </div>
          )}

          <DialogFooter>
            {modo === 'ver' ? (
              <>
                <Button variant="outline" onClick={() => setAberto(false)}>Fechar</Button>
                <Button onClick={() => { setErro(''); setTemAssinatura(false); setModo('assinar'); }} className="bg-slate-900 hover:bg-slate-800">
                  <PenTool className="w-4 h-4 mr-1" />
                  {cadastrada ? 'Trocar assinatura' : 'Assinar agora'}
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={() => (cadastrada ? setModo('ver') : setAberto(false))} disabled={salvando}>
                  Cancelar
                </Button>
                <Button onClick={salvar} disabled={!temAssinatura || salvando} className="bg-slate-900 hover:bg-slate-800">
                  {salvando && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
                  Salvar assinatura padrão
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}