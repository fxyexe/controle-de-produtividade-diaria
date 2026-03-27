import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Upload, Loader2 } from 'lucide-react';

export default function BotaoPublicar({ collapsed }) {
  const [publicando, setPublicando] = useState(false);
  const [versaoAtual, setVersaoAtual] = useState('1.0');
  const [configId, setConfigId] = useState(null);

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

  const publicar = async () => {
    setPublicando(true);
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

    // After 4s, turn off the overlay for everyone
    setTimeout(async () => {
      await base44.entities.ConfigSistema.update(id, { atualizando: false });
      setPublicando(false);
      // Reload the page after update
      window.location.reload();
    }, 4000);
  };

  return (
    <button
      onClick={publicar}
      disabled={publicando}
      title={collapsed ? `Publicar v${versaoAtual}` : ''}
      className={`w-full flex items-center rounded-lg font-medium transition-colors text-sm
        ${collapsed ? 'justify-center p-3' : 'gap-3 px-4 py-3'}
        ${publicando
          ? 'bg-green-400 cursor-not-allowed text-white'
          : 'bg-green-600 hover:bg-green-700 text-white'
        }`}
    >
      {publicando
        ? <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
        : <Upload className="w-4 h-4 shrink-0" />
      }
      {!collapsed && (
        <span>{publicando ? 'Publicando...' : `Publicar v${proximaVersao(versaoAtual)}`}</span>
      )}
    </button>
  );
}