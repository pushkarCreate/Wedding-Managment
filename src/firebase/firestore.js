import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  runTransaction,
  serverTimestamp,
  query,
  where,
} from 'firebase/firestore';
import { db, isFirebaseConfigured, ensureFirebaseSession } from './config';

/**
 * Returns a Firestore collection reference scoped strictly under weddings/{workspaceKey}/{name}.
 * This isolates each family's data behind their SHA-256 hashed shared-link token.
 */
export function scopedCollection(workspaceKey, collectionName) {
  if (!db) throw new Error('Firestore is not initialized.');
  if (!workspaceKey || !/^[a-f0-9]{64}$/.test(workspaceKey)) {
    throw new Error('Invalid workspace key.');
  }
  return collection(db, 'weddings', workspaceKey, collectionName);
}

export function scopedDoc(workspaceKey, collectionName, docId) {
  if (!db) throw new Error('Firestore is not initialized.');
  if (!workspaceKey || !/^[a-f0-9]{64}$/.test(workspaceKey)) {
    throw new Error('Invalid workspace key.');
  }
  return doc(db, 'weddings', workspaceKey, collectionName, docId);
}

export {
  db,
  isFirebaseConfigured,
  ensureFirebaseSession,
  onSnapshot,
  setDoc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  runTransaction,
  serverTimestamp,
  query,
  where,
};
