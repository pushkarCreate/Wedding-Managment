import { useEffect, useState } from 'react';
import {
  db,
  isFirebaseConfigured,
  ensureFirebaseSession,
  scopedCollection,
  onSnapshot,
} from '../firebase/firestore';
import { subscribeLocalStore } from '../services/localStore';
import { compareDateAsc } from '../utils/date';

export function useFutureExpenses(workspaceKey) {
  const [futureExpenses, setFutureExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!workspaceKey) {
      setFutureExpenses([]);
      setLoading(false);
      return undefined;
    }

    let active = true;
    let unsub = null;
    setLoading(true);
    setError('');

    async function subscribe() {
      if (isFirebaseConfigured && db) {
        try {
          await ensureFirebaseSession();
        } catch (err) {
          if (!active) return;
          setError(err?.message || 'Firebase authentication failed.');
          setLoading(false);
          return;
        }
        if (!active) return;

        unsub = onSnapshot(
          scopedCollection(workspaceKey, 'futureExpenses'),
          (snap) => {
            if (!active) return;
            const list = snap.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .sort((a, b) => compareDateAsc(a.expectedDate, b.expectedDate));
            setFutureExpenses(list);
            setLoading(false);
          },
          (err) => {
            if (!active) return;
            console.error('futureExpenses listener error:', err);
            setError('Failed to load planned expenses from Firestore.');
            setLoading(false);
          }
        );
      } else {
        unsub = subscribeLocalStore(workspaceKey, (store) => {
          if (!active) return;
          const list = [...(store.futureExpenses || [])].sort((a, b) =>
            compareDateAsc(a.expectedDate, b.expectedDate)
          );
          setFutureExpenses(list);
          setLoading(false);
        });
      }
    }

    subscribe();

    return () => {
      active = false;
      if (typeof unsub === 'function') unsub();
    };
  }, [workspaceKey]);

  return { futureExpenses, loading, error };
}
