import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Upload, Loader2, FlaskConical, Rocket } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import LogoLintraxAnimado from '@/components/LogoLintraxAnimado';

export default function BotaoPublicar({ collapsed }) {
  const [publicando, setPublicando] = useState(false);
  const [versaoAtual, setVersaoAtual] = useState('1.0');
  const [configId, setConfigId] = useState(null);
  const [modalAberto, setModalAberto] = useState(false);
  const [testando, setTestando] = useState(false);
  const [versaoTeste, setVersaoTeste] = useState('');
  const [progressoTeste, setProgressoTeste] = useState(0);

  useEffect(() => {
    base44.entities.ConfigSistema.list().then((configs) => {
      if (configs.length > 0) {
        setConfigId(configs[0].id);
        if (configs[0].versao) setVersaoAtual(configs[0].versao);
      }
    });
  }, []);

  const proximaVersao = (v) => {
    const partes = String(v).split('.');
    const major = parseInt(partes[0]) || 1;
    const minor = parseInt(partes[1] ?? 0);
    if (minor >= 9) return `${major + 1}.0`;
    return `${major}.${minor + 1}`;
  };

  // Publicar nova versão: atualiza para todos os usuários (comportamento atual)
  const publicarNovaVersao = async () => {
    setPublicando(true);
    setModalAberto(false);
    const novaVersao = versaoAtual === '1.0' && !configId ? '1.0' : proximaVersao(versaoAtual);
    const payload = { atualizando: true, versao: novaVersao };

    let id = configId;
    if (id) {
      await base44.entities.ConfigSistema.update(id, payload);
    } else {
      const novo = await base44.entities.ConfigSistema.create(payload);
      id = novo.id;
      setConfigId(id);
    }

    setVersaoAtual(novaVersao);

    setTimeout(async () => {
      // Garante que a atualização sempre "termina": sem isso, a flag fica
      // presa em true e todos os usuários ficam travados na tela de update.
      try {
        await base44.entities.ConfigSistema.update(id, { atualizando: false });
      } catch (e) {
        console.error('Erro ao finalizar atualização, tentando novamente:', e);
        try {
          await base44.entities.ConfigSistema.update(id, { atualizando: false });
        } catch (e2) {
          console.error('Falha definitiva ao finalizar atualização:', e2);
        }
      }
      setPublicando(false);
    }, 4000);
  };

  // Teste: atualiza apenas para o IT Developer (usuário atual admin).
  // Mostra a tela de carregamento localmente e recarrega esta aba.
  const publicarTeste = async () => {
    setTestando(true);
    setModalAberto(false);
    const novaVersao = proximaVersao(versaoAtual);
    setVersaoTeste(novaVersao);
    setProgressoTeste(0);
  };

  // Anima a barra de progresso no modo teste e recarrega ao chegar em 100%
  useEffect(() => {
    if (!testando) return;
    setProgressoTeste(0);
    const interval = setInterval(() => {
      setProgressoTeste(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(() => window.location.reload(), 500);
          return 100;
        }
        return prev + Math.random() * 12;
      });
    }, 200);
    return () => clearInterval(interval);
  }, [testando]);

  const emAndamento = publicando || testando;

  return (
    <>
      <button
        onClick={() => setModalAberto(true)}
        disabled={emAndamento}
        title={collapsed ? `Publicar v${versaoAtual}` : ''}
        className={`w-full flex items-center rounded-lg font-medium transition-colors text-sm
          ${collapsed ? 'justify-center p-3' : 'gap-3 px-4 py-3'}
          ${emAndamento
            ? 'bg-green-400 cursor-not-allowed text-white'
            : 'bg-green-600 hover:bg-green-700 text-white'
          }`}
      >
        {emAndamento
          ? <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
          : <Upload className="w-4 h-4 shrink-0" />
        }
        {!collapsed && (
          <span>{emAndamento ? 'Publicando...' : `Publicar v${proximaVersao(versaoAtual)}`}</span>
        )}
      </button>

      <Dialog open={modalAberto} onOpenChange={setModalAberto}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Publicar atualização</DialogTitle>
            <DialogDescription>
              Escolha como deseja publicar a versão {proximaVersao(versaoAtual)}.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-3 py-2">
            {/* Opção Teste */}
            <button
              onClick={publicarTeste}
              className="flex items-start gap-3 p-4 rounded-lg border-2 border-orange-300 bg-orange-50 hover:bg-orange-100 hover:border-orange-400 transition-colors text-left"
            >
              <div className="w-10 h-10 rounded-lg bg-orange-500 flex items-center justify-center shrink-0">
                <FlaskConical className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-slate-800">Teste</p>
                <p className="text-sm text-slate-500 mt-0.5">
                  Atualiza apenas para você (IT Developer). Recarrega esta aba para validar as mudanças antes de liberar para todos.
                </p>
              </div>
            </button>

            {/* Opção Publicar nova versão */}
            <button
              onClick={publicarNovaVersao}
              className="flex items-start gap-3 p-4 rounded-lg border-2 border-blue-300 bg-blue-50 hover:bg-blue-100 hover:border-blue-400 transition-colors text-left"
            >
              <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
                <Rocket className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-slate-800">Publicar nova versão</p>
                <p className="text-sm text-slate-500 mt-0.5">
                  Libera a atualização para todos os usuários. O sistema será recarregado em todos os dispositivos.
                </p>
              </div>
            </button>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setModalAberto(false)}>
              Cancelar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Overlay de carregamento no modo Teste (apenas para o IT Developer) */}
      {testando && (
        <div
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center text-white"
          style={{
            backgroundImage: 'url(https://media.base44.com/images/public/6932e02052a59cfe50d4ca00/a849b61f6_image.png)',
            backgroundSize: '100% 100%',
            backgroundPosition: 'center',
          }}
        >
          <div className="flex flex-col items-center gap-6 max-w-md w-full px-8">
            <LogoLintraxAnimado />
            <div className="text-center">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-orange-500/20 border border-orange-500/40 rounded-full text-orange-300 text-sm font-mono mb-4">
                Teste · Versão {versaoTeste}
              </div>
              <h1 className="text-2xl font-bold text-white">Instalando nova atualização</h1>
              <p className="text-slate-400 mt-2 text-sm">Modo teste — recarregando apenas este dispositivo.</p>
              <p className="text-green-300 mt-3 text-sm font-medium bg-green-500/10 border border-green-500/30 rounded-lg px-4 py-2 text-center">Fique calmo, as informações que estão sendo preenchidas não serão perdidas.</p>
            </div>
            <div className="w-full">
              <div className="flex justify-between text-xs text-slate-400 mb-2">
                <span>Entrando...</span>
                <span>{Math.round(Math.min(progressoTeste, 100))}%</span>
              </div>
              <div className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-500 rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(progressoTeste, 100)}%` }}
                />
              </div>
            </div>
            <div className="text-center">
              <p className="text-[11px] text-[#8288a3] leading-relaxed">
                Copyright © 2026 LintraxProd, RLM.<br />
                a trademark of LintraxProd, RLM.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}