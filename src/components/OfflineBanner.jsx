import React, { useState, useEffect } from 'react';
import { WifiOff, Loader2 } from 'lucide-react';

export default function OfflineBanner({ isOnline, isSyncing, pendingCount, onClearQueue }) {
  const [hideSyncing, setHideSyncing] = useState(false);

  useEffect(() => {
    if (isSyncing || pendingCount > 0) {
      setHideSyncing(false);
      const t = setTimeout(() => setHideSyncing(true), 10000);
      return () => clearTimeout(t);
    }
  }, [isSyncing, pendingCount]);

  if (isOnline && !isSyncing && pendingCount === 0) return null;

  if (!isOnline) {
    return (
      <div className="fixed bottom-20 md:bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2.5 bg-orange-600 text-white rounded-full shadow-lg text-sm font-medium animate-in slide-in-from-bottom-4">
        <WifiOff className="w-4 h-4 shrink-0" />
        Trabalhando offline — dados serão sincronizados ao reconectar
      </div>
    );
  }

  if ((isSyncing || pendingCount > 0) && !hideSyncing) {
    return (
      <div className="fixed bottom-20 md:bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-full shadow-lg text-sm font-medium animate-in slide-in-from-bottom-4">
        <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
        Sincronizando dados offline...
        {onClearQueue && (
          <button onClick={onClearQueue} className="ml-2 underline text-xs opacity-80 hover:opacity-100">Limpar</button>
        )}
      </div>
    );
  }

  return null;
}