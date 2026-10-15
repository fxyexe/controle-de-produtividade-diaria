import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { CloudUpload, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

// Envia ao Drive (Arquivo Morto) todas as folhas FINALIZADAS do tipo/RQ aberto.
// Percorre em lotes com cursor; em erro 429 (limite do Google) espera e tenta de novo.
export default function BotaoExportarTipoDrive({ tipo, codigo, label }) {
  const [enviando, setEnviando] = useState(false);
  const [progresso, setProgresso] = useState('');

  const invocarComEspera = async (payload) => {
    for (let tentativa = 1; tentativa <= 12; tentativa++) {
      try {
        const res = await base44.functions.invoke('exportarArquivoMortoDrive', payload);
        return res?.data;
      } catch (e) {
        if (tentativa === 12) throw e;
        await new Promise(r => setTimeout(r, 20000));
      }
    }
  };

  const exportar = async () => {
    setEnviando(true);
    let cursor = null;
    let idsPendentes = null;
    let enviados = 0;
    const falhas = [];
    try {
      for (let volta = 0; volta < 500; volta++) {
        const payload = { setor: 'acabamento', tipo, limite: 20 };
        if (idsPendentes?.length) payload.ids = idsPendentes;
        else if (cursor) payload.cursor = cursor;
        const dados = await invocarComEspera(payload);
        enviados += dados.enviados || 0;
        if (dados.falhas?.length) falhas.push(...dados.falhas);
        setProgresso(`${enviados} enviada(s)...`);
        if (dados.restantes?.length) {
          idsPendentes = dados.restantes;
        } else {
          idsPendentes = null;
          if (dados.proximoCursor) cursor = dados.proximoCursor;
          if (!dados.temMais) break;
          if (!cursor) break;
        }
      }
      if (enviados) toast.success(`${codigo}: ${enviados} folha(s) enviada(s) para o Drive.`);
      else toast.info(`${codigo}: nenhuma folha finalizada para enviar.`);
      if (falhas.length) toast.warning(`${falhas.length} folha(s) falharam (podem já estar no Drive ou sem linhas).`);
    } catch (e) {
      toast.error('Erro ao exportar: ' + (e?.response?.data?.error || e?.message || String(e)));
    } finally {
      setEnviando(false);
      setProgresso('');
    }
  };

  return (
    <button
      onClick={exportar}
      disabled={enviando}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 transition-all"
      title={`Enviar todas as folhas finalizadas de ${label} para o Google Drive`}
    >
      {enviando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CloudUpload className="w-3.5 h-3.5" />}
      {enviando ? `${progresso || 'Enviando...'}` : `${codigo} → Drive`}
    </button>
  );
}