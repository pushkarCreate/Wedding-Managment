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
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
} from '../firebase/firestore';
import {
  mutateLocalStore,
  readLocalStore,
  generateLocalId,
} from './localStore';

const MAIN_DOC_ID = 'main';

export async function initializeWorkspaceIfNeeded(workspaceKey, initialDetails = {}) {
  const detailsPayload = {
    weddingName:
      initialDetails.weddingName?.trim() || DEFAULT_WEDDING_DETAILS.weddingName,
    weddingDate: initialDetails.weddingDate || '',
    totalBudget: Math.max(0, Number(initialDetails.totalBudget) || 0),
    currency: initialDetails.currency || DEFAULT_WEDDING_DETAILS.currency,
    categoryBudgets: initialDetails.categoryBudgets || {},
  };

  if (isFirebaseConfigured && db) {
    await ensureFirebaseSession();
    const detailsRef = scopedDoc(workspaceKey, 'weddingDetails', MAIN_DOC_ID);
    const detailsSnap = await getDoc(detailsRef);

    if (!detailsSnap.exists()) {
      const batch = writeBatch(db);
      batch.set(detailsRef, {
        ...detailsPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const catCol = scopedCollection(workspaceKey, 'categories');
      const existingCats = await getDocs(catCol);
      if (existingCats.empty) {
        DEFAULT_CATEGORIES.forEach((name, idx) => {
          const id = `cat_${String(idx + 1).padStart(2, '0')}`;
          batch.set(scopedDoc(workspaceKey, 'categories', id), {
            name,
            createdAt: serverTimestamp(),
          });
        });
      }

      const fnCol = scopedCollection(workspaceKey, 'functions');
      const existingFns = await getDocs(fnCol);
      if (existingFns.empty) {
        DEFAULT_FUNCTIONS.forEach((name, idx) => {
          const id = `fn_${String(idx + 1).padStart(2, '0')}`;
          batch.set(scopedDoc(workspaceKey, 'functions', id), {
            name,
            createdAt: serverTimestamp(),
          });
        });
      }

      await batch.commit();
    }
    return;
  }

  // Local store fallback
  const existing = readLocalStore(workspaceKey);
  if (!existing.weddingDetails) {
    const now = new Date().toISOString();
    mutateLocalStore(workspaceKey, (store) => ({
      ...store,
      weddingDetails: {
        id: MAIN_DOC_ID,
        ...detailsPayload,
        createdAt: now,
        updatedAt: now,
      },
      categories:
        store.categories.length > 0
          ? store.categories
          : DEFAULT_CATEGORIES.map((name, idx) => ({
              id: `cat_${String(idx + 1).padStart(2, '0')}`,
              name,
              createdAt: now,
            })),
      functions:
        store.functions.length > 0
          ? store.functions
          : DEFAULT_FUNCTIONS.map((name, idx) => ({
              id: `fn_${String(idx + 1).padStart(2, '0')}`,
              name,
              createdAt: now,
            })),
    }));
  }
}

export async function updateWeddingDetails(workspaceKey, updates) {
  const cleanUpdates = {};
  if (updates.weddingName !== undefined) {
    cleanUpdates.weddingName = String(updates.weddingName).trim();
  }
  if (updates.weddingDate !== undefined) {
    cleanUpdates.weddingDate = String(updates.weddingDate || '');
  }
  if (updates.totalBudget !== undefined) {
    cleanUpdates.totalBudget = Math.max(0, Number(updates.totalBudget) || 0);
  }
  if (updates.currency !== undefined) {
    cleanUpdates.currency = String(updates.currency || 'INR');
  }
  if (updates.categoryBudgets !== undefined) {
    const normalized = {};
    for (const [key, val] of Object.entries(updates.categoryBudgets || {})) {
      const amount = Math.max(0, Number(val) || 0);
      if (amount > 0) normalized[key] = amount;
    }
    cleanUpdates.categoryBudgets = normalized;
  }

  if (isFirebaseConfigured && db) {
    await ensureFirebaseSession();
    const ref = scopedDoc(workspaceKey, 'weddingDetails', MAIN_DOC_ID);
    await setDoc(
      ref,
      {
        ...cleanUpdates,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return;
  }

  const now = new Date().toISOString();
  mutateLocalStore(workspaceKey, (store) => ({
    ...store,
    weddingDetails: {
      ...DEFAULT_WEDDING_DETAILS,
      ...(store.weddingDetails || {}),
      ...cleanUpdates,
      id: MAIN_DOC_ID,
      updatedAt: now,
    },
  }));
}

export async function addCategory(workspaceKey, name, existingNames = []) {
  const trimmed = String(name || '').trim();
  if (!trimmed) throw new Error('Category name cannot be empty.');
  const exists = existingNames.some(
    (item) => item.toLowerCase() === trimmed.toLowerCase()
  );
  if (exists) throw new Error('This category already exists.');

  if (isFirebaseConfigured && db) {
    await ensureFirebaseSession();
    const docRef = await addDoc(scopedCollection(workspaceKey, 'categories'), {
      name: trimmed,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  }

  const id = generateLocalId('cat');
  mutateLocalStore(workspaceKey, (store) => ({
    ...store,
    categories: [
      ...store.categories,
      { id, name: trimmed, createdAt: new Date().toISOString() },
    ],
  }));
  return id;
}

export async function deleteCategory(workspaceKey, categoryId) {
  if (!categoryId) return;
  if (isFirebaseConfigured && db) {
    await ensureFirebaseSession();
    await deleteDoc(scopedDoc(workspaceKey, 'categories', categoryId));
    return;
  }
  mutateLocalStore(workspaceKey, (store) => ({
    ...store,
    categories: store.categories.filter((c) => c.id !== categoryId),
  }));
}

export async function addWeddingFunction(workspaceKey, name, existingNames = []) {
  const trimmed = String(name || '').trim();
  if (!trimmed) throw new Error('Function name cannot be empty.');
  const exists = existingNames.some(
    (item) => item.toLowerCase() === trimmed.toLowerCase()
  );
  if (exists) throw new Error('This wedding function already exists.');

  if (isFirebaseConfigured && db) {
    await ensureFirebaseSession();
    const docRef = await addDoc(scopedCollection(workspaceKey, 'functions'), {
      name: trimmed,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  }

  const id = generateLocalId('fn');
  mutateLocalStore(workspaceKey, (store) => ({
    ...store,
    functions: [
      ...store.functions,
      { id, name: trimmed, createdAt: new Date().toISOString() },
    ],
  }));
  return id;
}

export async function deleteWeddingFunction(workspaceKey, functionId) {
  if (!functionId) return;
  if (isFirebaseConfigured && db) {
    await ensureFirebaseSession();
    await deleteDoc(scopedDoc(workspaceKey, 'functions', functionId));
    return;
  }
  mutateLocalStore(workspaceKey, (store) => ({
    ...store,
    functions: store.functions.filter((f) => f.id !== functionId),
  }));
}

export async function resetWorkspaceData(workspaceKey) {
  if (isFirebaseConfigured && db) {
    await ensureFirebaseSession();
    const colsToClear = ['expenses', 'futureExpenses', 'payments'];
    const allDocs = [];
    for (const colName of colsToClear) {
      const snap = await getDocs(scopedCollection(workspaceKey, colName));
      snap.forEach((docSnap) => allDocs.push(docSnap.ref));
    }

    // Firestore batch limit is 500 operations
    for (let i = 0; i < allDocs.length; i += 400) {
      const batch = writeBatch(db);
      allDocs.slice(i, i + 400).forEach((ref) => batch.delete(ref));
      await batch.commit();
    }

    await setDoc(
      scopedDoc(workspaceKey, 'weddingDetails', MAIN_DOC_ID),
      {
        totalBudget: 0,
        categoryBudgets: {},
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return;
  }

  mutateLocalStore(workspaceKey, (store) => ({
    ...store,
    expenses: [],
    futureExpenses: [],
    payments: [],
    weddingDetails: {
      ...DEFAULT_WEDDING_DETAILS,
      ...(store.weddingDetails || {}),
      totalBudget: 0,
      categoryBudgets: {},
      updatedAt: new Date().toISOString(),
    },
  }));
}
