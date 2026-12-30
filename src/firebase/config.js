import { initializeApp, getApps } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth, signInAnonymously } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

const ENV_FIELD_MAP = [
  ['apiKey', 'VITE_FIREBASE_API_KEY'],
  ['authDomain', 'VITE_FIREBASE_AUTH_DOMAIN'],
  ['projectId', 'VITE_FIREBASE_PROJECT_ID'],
  ['storageBucket', 'VITE_FIREBASE_STORAGE_BUCKET'],
  ['messagingSenderId', 'VITE_FIREBASE_MESSAGING_SENDER_ID'],
  ['appId', 'VITE_FIREBASE_APP_ID'],
];

const PLACEHOLDER_TOKENS = [
  'your_api_key_here',
  'your_project_id',
  'your_messaging_sender_id',
  'your_app_id',
];

function isRealValue(val) {
  if (!val || typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  return !PLACEHOLDER_TOKENS.some((token) => trimmed.includes(token));
}

export const missingFirebaseVars = ENV_FIELD_MAP.filter(
  ([field]) => !isRealValue(firebaseConfig[field])
).map(([, envName]) => envName);

export const isFirebaseConfigured = Boolean(
  isRealValue(firebaseConfig.apiKey) &&
    isRealValue(firebaseConfig.authDomain) &&
    isRealValue(firebaseConfig.projectId) &&
    isRealValue(firebaseConfig.appId)
);

export const useAnonAuth =
  String(import.meta.env.VITE_FIREBASE_USE_ANON_AUTH || '').toLowerCase() ===
  'true';

let app = null;
let db = null;
let auth = null;
let authReadyPromise = null;
let initError = '';

if (isFirebaseConfigured) {
  try {
    app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
    db = getFirestore(app);
    if (useAnonAuth) {
      auth = getAuth(app);
    }
  } catch (error) {
    console.error('Firebase initialization failed:', error);
    initError = error?.message || 'Firebase initialization failed.';
    db = null;
  }
}

export async function ensureFirebaseSession() {
  if (!isFirebaseConfigured || !db) return false;
  if (!useAnonAuth || !auth) return true;
  if (auth.currentUser) return true;
  if (!authReadyPromise) {
    authReadyPromise = signInAnonymously(auth)
      .then(() => true)
      .catch((error) => {
        authReadyPromise = null;
        throw error;
      });
  }
  return authReadyPromise;
}

export { app, db, auth, firebaseConfig, initError };
