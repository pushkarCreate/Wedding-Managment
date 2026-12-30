import { useEffect, useState } from 'react';
import {
  db,
  isFirebaseConfigured,
  ensureFirebaseSession,
  scopedCollection,
  onSnapshot,
} from '../firebase/firestore';
import { subscribeLocalStore } from '../services/localStore';
import { compareDateDesc } from '../utils/date';

export function usePayments(workspaceKey) {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!workspaceKey) {
      setPayments([]);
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
          scopedCollection(workspaceKey, 'payments'),
          (snap) => {
            if (!active) return;
            const list = snap.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .sort((a, b) => compareDateDesc(a.paymentDate, b.paymentDate));
            setPayments(list);
            setLoading(false);
          },
          (err) => {
            if (!active) return;
            console.error('payments listener error:', err);
            setError('Failed to load payment records.');
            setLoading(false);
          }
        );
      } else {
        unsub = subscribeLocalStore(workspaceKey, (store) => {
          if (!active) return;
          const list = [...(store.payments || [])].sort((a, b) =>
            compareDateDesc(a.paymentDate, b.paymentDate)
          );
          setPayments(list);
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

  return { payments, loading, error };
}
