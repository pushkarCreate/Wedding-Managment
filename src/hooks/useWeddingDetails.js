import { useEffect, useState } from 'react';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_FUNCTIONS,
  DEFAULT_WEDDING_DETAILS,
} from '../constants/defaults';
import {
  db,
  isFirebaseConfigured,
  ensureFirebaseSession,
  scopedCollection,
  scopedDoc,
  onSnapshot,
} from '../firebase/firestore';
import { subscribeLocalStore } from '../services/localStore';
import { initializeWorkspaceIfNeeded } from '../services/weddingService';

export function useWeddingDetails(workspaceKey) {
  const [weddingDetails, setWeddingDetails] = useState(DEFAULT_WEDDING_DETAILS);
  const [categories, setCategories] = useState(
    DEFAULT_CATEGORIES.map((name, idx) => ({ id: `default_cat_${idx}`, name }))
  );
  const [functions, setFunctions] = useState(
    DEFAULT_FUNCTIONS.map((name, idx) => ({ id: `default_fn_${idx}`, name }))
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!workspaceKey) {
      setLoading(false);
      return undefined;
    }

    let active = true;
    const unsubs = [];
    setLoading(true);
    setError('');

    async function start() {
      try {
        await initializeWorkspaceIfNeeded(workspaceKey);
      } catch (err) {
        if (!active) return;
        console.error('Failed to initialize workspace:', err);
        setError(
          err?.message ||
            'Could not connect to the database. Check your Firebase setup and rules.'
        );
        setLoading(false);
        return;
      }

      if (!active) return;

      if (isFirebaseConfigured && db) {
        try {
          await ensureFirebaseSession();
        } catch (err) {
          if (!active) return;
          setError(err?.message || 'Firebase authentication failed.');
          setLoading(false);
          return;
        }

        let detailsLoaded = false;
        const markDone = () => {
          if (!detailsLoaded && active) {
            detailsLoaded = true;
            setLoading(false);
          }
        };

        unsubs.push(
          onSnapshot(
            scopedDoc(workspaceKey, 'weddingDetails', 'main'),
            (snap) => {
              if (!active) return;
              if (snap.exists()) {
                setWeddingDetails({
                  ...DEFAULT_WEDDING_DETAILS,
                  ...snap.data(),
                  categoryBudgets: snap.data()?.categoryBudgets || {},
                });
              }
              markDone();
            },
            (err) => {
              if (!active) return;
              console.error('weddingDetails listener error:', err);
              setError(
                err?.code === 'permission-denied'
                  ? 'Firestore permission denied. Please deploy the latest firestore.rules to your Firebase project.'
                  : 'Unable to sync wedding details. Please verify your Firebase configuration, Firestore rules, and share link.'
              );
              setLoading(false);
            }
          )
        );

        unsubs.push(
          onSnapshot(
            scopedCollection(workspaceKey, 'categories'),
            (snap) => {
              if (!active) return;
              const list = snap.docs
                .map((d) => ({ id: d.id, ...d.data() }))
                .sort((a, b) => a.id.localeCompare(b.id));
              if (list.length > 0) setCategories(list);
            },
            (err) => console.error('categories listener error:', err)
          )
        );

        unsubs.push(
          onSnapshot(
            scopedCollection(workspaceKey, 'functions'),
            (snap) => {
              if (!active) return;
              const list = snap.docs
                .map((d) => ({ id: d.id, ...d.data() }))
                .sort((a, b) => a.id.localeCompare(b.id));
              if (list.length > 0) setFunctions(list);
            },
            (err) => console.error('functions listener error:', err)
          )
        );
      } else {
        unsubs.push(
          subscribeLocalStore(workspaceKey, (store) => {
            if (!active) return;
            setWeddingDetails({
              ...DEFAULT_WEDDING_DETAILS,
              ...(store.weddingDetails || {}),
              categoryBudgets: store.weddingDetails?.categoryBudgets || {},
            });
            setCategories(
              store.categories?.length > 0
                ? store.categories
                : DEFAULT_CATEGORIES.map((name, idx) => ({
                    id: `cat_${idx}`,
                    name,
                  }))
            );
            setFunctions(
              store.functions?.length > 0
                ? store.functions
                : DEFAULT_FUNCTIONS.map((name, idx) => ({
                    id: `fn_${idx}`,
                    name,
                  }))
            );
            setLoading(false);
          })
        );
      }
    }

    start();

    return () => {
      active = false;
      unsubs.forEach((unsub) => {
        if (typeof unsub === 'function') unsub();
      });
    };
  }, [workspaceKey]);

  return {
    weddingDetails,
    categories,
    categoryNames: categories.map((c) => c.name),
    functions,
    functionNames: functions.map((f) => f.name),
    loading,
    error,
  };
}
