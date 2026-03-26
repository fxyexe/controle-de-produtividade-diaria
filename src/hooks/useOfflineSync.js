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
  const [pendingCount, setPendingCount] = useState(() => loadQueue().length);
  const syncFnsRef = useRef({});

  const updatePending = () => {
    setPendingCount(loadQueue().length);
  };

  const flushQueue = useCallback(async () => {
    const queue = loadQueue();
    if (queue.length === 0) return;

    setIsSyncing(true);
    const failed = [];

    for (const item of queue) {
      try {
        const fn = syncFnsRef.current[item.entityName];
        if (fn) {
          await fn(item.id, item.data);
        }
      } catch {
        failed.push(item);
      }
    }

    saveQueue(failed);
    updatePending();
    setIsSyncing(false);
  }, []);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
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

  return { isOnline, isSyncing, pendingCount, registerSaveFn, queueSave, flushQueue };
}