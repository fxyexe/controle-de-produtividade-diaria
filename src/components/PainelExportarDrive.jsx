import React, { useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { HardDriveDownload, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

const SETORES = [
  { key: 'acabamento', label: 'Acabamento' },
  { key: 'laminadora', label: 'Laminadora' },
  { key: 'producao', label: 'Colagem — Controle de Produção' },
];

export default function PainelExportarDrive({ collapsed }) {
  const [aberto, setAberto] = useState(false);
  const [rodando, setRodando] = useState(false);
  const [estado, setEstado] = useState({});
  const [erro, setErro] = useState('');
  const cancelarRef = useRef(false);

  // O Drive e a plataforma limitam chamadas em sequência. Quando isso acontece
  // (429), espera um pouco e tenta de novo em vez de parar a exportação.
  const invocarComEspera = async (payload) => {
    for (let tentativa = 1; tentativa <= 8; tentativa++) {
      try {
        const res = await base44.functions.invoke('exportarArquivoMortoDrive', payload);
        return res?.data;
      } catch (e) {
        if (tentativa === 8) throw e;
        await new Promise(r => setTimeout(r, 5000 * tentativa));
      }
    }
  };

  const exportarSetor = async (setor) => {
    const chave = `driveCursor_${setor}`;
    let salvo = {};
    try { salvo = JSON.parse(localStorage.getItem(chave) || '{}'); } catch { salvo = {}; }

    let cursor = salvo.cursor || null;
    let temMais = true;
    let restantes = salvo.restantes || [];
    let soma = 0;
    let total = null;

    const guardarProgresso = () =>
      localStorage.setItem(chave, JSON.stringify({ cursor, restantes }));

    const marcar = (status) =>
      setEstado(prev => ({ ...prev, [setor]: { enviados: soma, total, status } }));

    marcar('rodando');
    while (restantes.length > 0 || temMais) {
      if (cancelarRef.current) {
        guardarProgresso();
        marcar('parado');
        return;
      }
      const usarIds = restantes.length > 0;
      const d = await invocarComEspera({
        setor,
        limite: 60,
        cursor: usarIds ? undefined : cursor || undefined,
        ids: usarIds ? restantes : undefined,
      });
      if (d?.error) throw new Error(d.error);
      if (d?.total) total = d.total;
      soma += d?.enviados || 0;
      marcar('rodando');

      if (usarIds) {
        restantes = d.restantes || [];
        guardarProgresso();
        continue;
      }
      temMais = !!d.temMais;
      cursor = d.proximoCursor;
      restantes = d.restantes || [];
      guardarProgresso();
    }
    localStorage.removeItem(chave);
    marcar('concluido');
  };

  const iniciar = async (setores) => {
    cancelarRef.current = false;
    setRodando(true);
    setErro('');
    try {
      for (const setor of setores) await exportarSetor(setor);
    } catch (e) {
      setErro(e?.response?.data?.error || e?.message || String(e));
    } finally {
      setRodando(false);
    }
  };

  const resumo = (key) => {
    const s = estado[key];
    if (!s) return 'Pronto para enviar';
    if (s.status === 'rodando') return `Enviando… ${s.enviados}${s.total ? ` de ${s.total}` : ''}`;
    if (s.status === 'concluido') return `Concluído — ${s.enviados} arquivo(s)`;
    if (s.status === 'parado') return `Parado em ${s.enviados} arquivo(s)`;
    return 'Pronto para enviar';
  };

  return (
    <>
      <button
        onClick={() => setAberto(true)}
        disabled={rodando}
        title={collapsed ? 'Exportar Arquivo Morto' : ''}
        className={`w-full flex items-center rounded-lg font-medium transition-colors text-sm
          ${collapsed ? 'justify-center p-3' : 'gap-3 px-4 py-3'}
          ${rodando ? 'bg-slate-400 cursor-not-allowed text-white' : 'bg-slate-700 hover:bg-slate-800 text-white'}`}
      >
        {rodando ? <Loader2 className="w-4 h-4 shrink-0 animate-spin" /> : <HardDriveDownload className="w-4 h-4 shrink-0" />}
        {!collapsed && <span>{rodando ? 'Exportando…' : 'Exportar p/ Drive'}</span>}
      </button>

      <Dialog open={aberto} onOpenChange={(v) => { if (!rodando) setAberto(v); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Exportar Arquivo Morto para o Drive</DialogTitle>
            <DialogDescription>
              Envia todas as folhas finalizadas para a conta brasnilepcp@gmail.com, uma pasta por setor.
              O envio continua de onde parou se você fechar a janela.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-2">
            {SETORES.map(({ key, label }) => {
              const s = estado[key];
              const concluido = s?.status === 'concluido';
              return (
                <div key={key} className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border">
                  <div className="flex items-center gap-2 min-w-0">
                    {concluido
                      ? <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                      : s?.status === 'rodando'
                        ? <Loader2 className="w-4 h-4 text-slate-500 animate-spin shrink-0" />
                        : <HardDriveDownload className="w-4 h-4 text-slate-400 shrink-0" />}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">{label}</p>
                      <p className="text-xs text-slate-500">{resumo(key)}</p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={rodando}
                    onClick={() => iniciar([key])}
                  >
                    Exportar
                  </Button>
                </div>
              );
            })}
          </div>

          {erro && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{erro}</span>
            </div>
          )}

          <DialogFooter>
            {rodando ? (
              <Button variant="outline" onClick={() => { cancelarRef.current = true; }}>
                Parar
              </Button>
            ) : (
              <>
                <Button variant="outline" onClick={() => setAberto(false)}>Fechar</Button>
                <Button onClick={() => iniciar(SETORES.map(s => s.key))}>
                  Exportar tudo
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}