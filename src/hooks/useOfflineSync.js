import { useState, useEffect, useRef, useCallback } from 'react';

const QUEUE_KEY = 'qualidade_offline_queue';

function loadQueue() {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveQueue(queue) {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

export function useOfflineSync() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);
  const syncFnsRef = useRef({});

  // Limpa itens com mais de 24h (presos/obsoletos)
  const cleanStaleItems = useCallback(() => {
    const queue = loadQueue();
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    const fresh = queue.filter(item => item.ts && item.ts > cutoff);
    if (fresh.length !== queue.length) {
      saveQueue(fresh);
    }
    return fresh;
  }, []);

  const [pendingCount, setPendingCount] = useState(() => {
    const queue = loadQueue();
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    return queue.filter(item => item.ts && item.ts > cutoff).length;
  });

  const updatePending = useCallback(() => {
    setPendingCount(loadQueue().length);
  }, []);

  const flushQueue = useCallback(async () => {
    const queue = loadQueue();
    if (queue.length === 0) {
      setIsSyncing(false);
      return;
    }

    setIsSyncing(true);
    const failed = [];

    for (const item of queue) {
      const fn = syncFnsRef.current[item.entityName];
      if (!fn) {
        // Sem handler registrado = item obsoleto, descarta
        continue;
      }
      try {
        await fn(item.id, item.data);
      } catch {
        failed.push(item);
      }
    }

    saveQueue(failed);
    updatePending();
    setIsSyncing(false);
  }, []);

  // Limpar fila completamente (escape hatch)
  const clearQueue = useCallback(() => {
    saveQueue([]);
    updatePending();
    setIsSyncing(false);
  }, [updatePending]);

  // Flush automático ao montar (com delay para aguardar registerSaveFn)
  useEffect(() => {
    cleanStaleItems();
    updatePending();
    if (navigator.onLine) {
      const timer = setTimeout(() => flushQueue(), 800);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      cleanStaleItems();
      flushQueue();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [flushQueue]);

  // Register a save function for an entity
  const registerSaveFn = useCallback((entityName, fn) => {
    syncFnsRef.current[entityName] = fn;
  }, []);

  // Queue or immediate save
  const queueSave = useCallback((entityName, id, data) => {
    const queue = loadQueue();
    // Upsert: replace existing entry for same id to avoid duplicates
    const idx = queue.findIndex(q => q.entityName === entityName && q.id === id);
    const entry = { entityName, id, data, ts: Date.now() };
    if (idx >= 0) {
      queue[idx] = entry;
    } else {
      queue.push(entry);
    }
    saveQueue(queue);
    updatePending();
  }, []);

  return { isOnline, isSyncing, pendingCount, registerSaveFn, queueSave, flushQueue, clearQueue };
}