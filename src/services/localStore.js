/**
 * Local real-time store fallback used ONLY when Firebase env vars are not yet configured.
 * Supports multi-tab real-time sync via BroadcastChannel + window "storage" events.
 * Uses the exact same collection structure & SHA-256 workspace key isolation as Firestore.
 */

const STORAGE_PREFIX = 'vivahledger_store_v1_';
const listeners = new Map();
let channel = null;

try {
  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel('vivahledger_sync');
    channel.onmessage = (event) => {
      const { workspaceKey } = event?.data || {};
      if (workspaceKey) notify(workspaceKey);
    };
  }
} catch {
  channel = null;
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key && event.key.startsWith(STORAGE_PREFIX)) {
      const workspaceKey = event.key.slice(STORAGE_PREFIX.length);
      notify(workspaceKey);
    }
  });
}

function createEmptyStore() {
  return {
    weddingDetails: null,
    expenses: [],
    futureExpenses: [],
    categories: [],
    functions: [],
    payments: [],
  };
}

export function readLocalStore(workspaceKey) {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + workspaceKey);
    if (!raw) return createEmptyStore();
    const parsed = JSON.parse(raw);
    return {
      ...createEmptyStore(),
      ...parsed,
    };
  } catch {
    return createEmptyStore();
  }
}

export function writeLocalStore(workspaceKey, nextStore) {
  localStorage.setItem(STORAGE_PREFIX + workspaceKey, JSON.stringify(nextStore));
  notify(workspaceKey);
  if (channel) {
    try {
      channel.postMessage({ workspaceKey, ts: Date.now() });
    } catch {
      // Ignore BroadcastChannel errors
    }
  }
}

export function mutateLocalStore(workspaceKey, mutator) {
  const current = readLocalStore(workspaceKey);
  const next = mutator(current);
  writeLocalStore(workspaceKey, next);
  return next;
}

export function subscribeLocalStore(workspaceKey, callback) {
  if (!listeners.has(workspaceKey)) {
    listeners.set(workspaceKey, new Set());
  }
  const set = listeners.get(workspaceKey);
  set.add(callback);
  callback(readLocalStore(workspaceKey));
  return () => {
    set.delete(callback);
    if (set.size === 0) listeners.delete(workspaceKey);
  };
}

function notify(workspaceKey) {
  const set = listeners.get(workspaceKey);
  if (!set) return;
  const snapshot = readLocalStore(workspaceKey);
  for (const cb of set) {
    try {
      cb(snapshot);
    } catch (error) {
      console.error('Local store listener error:', error);
    }
  }
}

export function generateLocalId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}
