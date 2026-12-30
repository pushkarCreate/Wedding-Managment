import {
  db,
  isFirebaseConfigured,
  ensureFirebaseSession,
  scopedCollection,
  scopedDoc,
  getDoc,
  getDocs,
  writeBatch,
  serverTimestamp,
} from '../firebase/firestore';
import {
  readLocalStore,
  writeLocalStore,
  hasMeaningfulLocalData,
  generateLocalId,
} from './localStore';
import { derivePaymentStatus, roundMoney } from '../utils/calculations';
import { getTodayISO, isValidDateString } from '../utils/date';

const MAIN_DOC_ID = 'main';
const BACKUP_FORMAT_VERSION = 1;

/**
 * Computes human-readable counts for a local store or backup payload.
 */
export function getStoreSummaryCounts(store) {
  return {
    weddingName: store?.weddingDetails?.weddingName || 'Our Family Wedding',
    totalBudget: Number(store?.weddingDetails?.totalBudget) || 0,
    expenses: Array.isArray(store?.expenses) ? store.expenses.length : 0,
    futureExpenses: Array.isArray(store?.futureExpenses)
      ? store.futureExpenses.length
      : 0,
    payments: Array.isArray(store?.payments) ? store.payments.length : 0,
    categories: Array.isArray(store?.categories) ? store.categories.length : 0,
    functions: Array.isArray(store?.functions) ? store.functions.length : 0,
  };
}

/**
 * Checks whether there is recoverable localStorage data for the given workspaceKey.
 * Never modifies or deletes localStorage.
 */
export function inspectLocalBackup(workspaceKey) {
  if (!workspaceKey) return null;
  const store = readLocalStore(workspaceKey);
  if (!hasMeaningfulLocalData(store)) return null;
  return {
    store,
    counts: getStoreSummaryCounts(store),
  };
}

function buildExpenseFingerprint(item) {
  const title = String(item?.title || '').trim().toLowerCase();
  const amount = roundMoney(Number(item?.amount) || 0);
  const date = String(item?.date || '').trim();
  const category = String(item?.category || '').trim().toLowerCase();
  return `${title}|${amount}|${date}|${category}`;
}

function buildFutureFingerprint(item) {
  const title = String(item?.title || '').trim().toLowerCase();
  const amount = roundMoney(Number(item?.expectedAmount) || 0);
  const date = String(item?.expectedDate || '').trim();
  const category = String(item?.category || '').trim().toLowerCase();
  return `${title}|${amount}|${date}|${category}`;
}

function buildPaymentFingerprint(item) {
  const expenseId = String(item?.expenseId || '').trim();
  const amount = roundMoney(Number(item?.amount) || 0);
  const date = String(item?.paymentDate || '').trim();
  return `${expenseId}|${amount}|${date}`;
}

function sanitizeExpenseDoc(item) {
  const amount = roundMoney(Number(item?.amount) || 0);
  if (amount <= 0) return null;
  const rawPaid = roundMoney(
    item?.paymentStatus === 'Paid'
      ? amount
      : item?.paymentStatus === 'Unpaid'
      ? 0
      : Number(item?.amountPaid) || 0
  );
  const amountPaid = Math.min(amount, Math.max(0, rawPaid));
  const date = isValidDateString(item?.date) ? item.date : getTodayISO();
  const paymentStatus = derivePaymentStatus(amount, amountPaid);

  return {
    title: String(item?.title || 'Untitled Expense').trim().slice(0, 180),
    category: String(item?.category || 'Miscellaneous').trim().slice(0, 80),
    amount,
    date,
    function: String(item?.function || 'Other').trim().slice(0, 80),
    vendorName: String(item?.vendorName || '').trim().slice(0, 140),
    paidBy: String(item?.paidBy || '').trim().slice(0, 100),
    paymentStatus,
    paymentMethod: String(item?.paymentMethod || 'UPI').trim().slice(0, 40),
    amountPaid,
    nextPaymentDate:
      paymentStatus === 'Paid' ? '' : String(item?.nextPaymentDate || '').slice(0, 20),
    notes: String(item?.notes || '').trim().slice(0, 1000),
    ...(item?.sourceFutureExpenseId
      ? { sourceFutureExpenseId: String(item.sourceFutureExpenseId).slice(0, 120) }
      : {}),
  };
}

function sanitizeFutureDoc(item) {
  const expectedAmount = roundMoney(Number(item?.expectedAmount) || 0);
  if (expectedAmount <= 0) return null;
  const priority = ['High', 'Medium', 'Low'].includes(item?.priority)
    ? item.priority
    : 'Medium';
  const status = item?.status === 'Converted' ? 'Converted' : 'Planned';
  return {
    title: String(item?.title || 'Planned Expense').trim().slice(0, 180),
    category: String(item?.category || 'Miscellaneous').trim().slice(0, 80),
    expectedAmount,
    expectedDate: String(item?.expectedDate || '').slice(0, 20),
    function: String(item?.function || 'Other').trim().slice(0, 80),
    vendorName: String(item?.vendorName || '').trim().slice(0, 140),
    priority,
    notes: String(item?.notes || '').trim().slice(0, 1000),
    status,
    convertedExpenseId: String(item?.convertedExpenseId || '').slice(0, 120),
    ...(item?.actualAmount !== undefined && Number(item.actualAmount) > 0
      ? { actualAmount: roundMoney(Number(item.actualAmount)) }
      : {}),
  };
}

function sanitizePaymentDoc(item) {
  const amount = roundMoney(Number(item?.amount) || 0);
  const expenseId = String(item?.expenseId || '').trim().slice(0, 100);
  if (amount <= 0 || !expenseId) return null;
  const paymentDate = isValidDateString(item?.paymentDate)
    ? item.paymentDate
    : getTodayISO();
  return {
    expenseId,
    amount,
    paymentDate,
    paymentMethod: String(item?.paymentMethod || 'UPI').trim().slice(0, 40),
    notes: String(item?.notes || '').trim().slice(0, 500),
  };
}

async function commitWriteOpsInChunks(ops) {
  const CHUNK_SIZE = 380; // Safely under Firestore's 500-op batch limit
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    ops.slice(i, i + CHUNK_SIZE).forEach(({ ref, data, merge }) => {
      if (merge) {
        batch.set(ref, data, { merge: true });
      } else {
        batch.set(ref, data);
      }
    });
    await batch.commit();
  }
}

/**
 * Safely and idempotently migrates a tracker data snapshot into Firestore.
 * - Never deletes localStorage data.
 * - Never blindly overwrites existing Firestore records.
 * - Deduplicates by both document ID and content fingerprint.
 * - Safe to retry multiple times.
 */
export async function migrateDataToFirestore(workspaceKey, sourceStore) {
  if (!isFirebaseConfigured || !db) {
    throw new Error(
      'Firebase Firestore is not configured yet. Add your real VITE_FIREBASE_* values to .env or Vercel first.'
    );
  }
  if (!workspaceKey || !/^[a-f0-9]{64}$/.test(workspaceKey)) {
    throw new Error('Invalid wedding workspace key.');
  }

  await ensureFirebaseSession();

  const report = {
    weddingDetailsUpdated: false,
    expensesAdded: 0,
    expensesSkipped: 0,
    futureAdded: 0,
    futureSkipped: 0,
    paymentsAdded: 0,
    paymentsSkipped: 0,
    categoriesAdded: 0,
    functionsAdded: 0,
  };

  // Read existing Firestore state first so we NEVER overwrite or duplicate records
  const [
    detailsSnap,
    expSnap,
    futureSnap,
    paySnap,
    catSnap,
    fnSnap,
  ] = await Promise.all([
    getDoc(scopedDoc(workspaceKey, 'weddingDetails', MAIN_DOC_ID)),
    getDocs(scopedCollection(workspaceKey, 'expenses')),
    getDocs(scopedCollection(workspaceKey, 'futureExpenses')),
    getDocs(scopedCollection(workspaceKey, 'payments')),
    getDocs(scopedCollection(workspaceKey, 'categories')),
    getDocs(scopedCollection(workspaceKey, 'functions')),
  ]);

  const ops = [];

  // 1. Wedding details — only write missing fields / never overwrite an existing custom tracker
  const srcDetails = sourceStore?.weddingDetails;
  if (srcDetails) {
    if (!detailsSnap.exists()) {
      ops.push({
        ref: scopedDoc(workspaceKey, 'weddingDetails', MAIN_DOC_ID),
        data: {
          weddingName: String(srcDetails.weddingName || 'Our Family Wedding').trim(),
          weddingDate: String(srcDetails.weddingDate || ''),
          totalBudget: Math.max(0, Number(srcDetails.totalBudget) || 0),
          currency: String(srcDetails.currency || 'INR'),
          categoryBudgets: srcDetails.categoryBudgets || {},
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        merge: false,
      });
      report.weddingDetailsUpdated = true;
    } else {
      const existing = detailsSnap.data() || {};
      const patch = {};
      if (
        (!existing.weddingName || existing.weddingName === 'Our Family Wedding') &&
        srcDetails.weddingName &&
        srcDetails.weddingName !== 'Our Family Wedding'
      ) {
        patch.weddingName = String(srcDetails.weddingName).trim();
      }
      if (!existing.weddingDate && srcDetails.weddingDate) {
        patch.weddingDate = String(srcDetails.weddingDate);
      }
      if (
        !(Number(existing.totalBudget) > 0) &&
        Number(srcDetails.totalBudget) > 0
      ) {
        patch.totalBudget = Math.max(0, Number(srcDetails.totalBudget));
      }
      const existingBudgets = existing.categoryBudgets || {};
      const srcBudgets = srcDetails.categoryBudgets || {};
      const mergedBudgets = { ...srcBudgets, ...existingBudgets };
      if (Object.keys(mergedBudgets).length > Object.keys(existingBudgets).length) {
        patch.categoryBudgets = mergedBudgets;
      }
      if (Object.keys(patch).length > 0) {
        ops.push({
          ref: scopedDoc(workspaceKey, 'weddingDetails', MAIN_DOC_ID),
          data: { ...patch, updatedAt: serverTimestamp() },
          merge: true,
        });
        report.weddingDetailsUpdated = true;
      }
    }
  }

  // 2. Categories (deduplicate by case-insensitive name & ID)
  const existingCatIds = new Set();
  const existingCatNames = new Set();
  catSnap.forEach((d) => {
    existingCatIds.add(d.id);
    if (d.data()?.name) existingCatNames.add(String(d.data().name).toLowerCase());
  });
  for (const cat of sourceStore?.categories || []) {
    const name = String(cat?.name || '').trim();
    if (!name || existingCatNames.has(name.toLowerCase())) continue;
    const id = cat?.id && !existingCatIds.has(cat.id) ? cat.id : generateLocalId('cat');
    existingCatIds.add(id);
    existingCatNames.add(name.toLowerCase());
    ops.push({
      ref: scopedDoc(workspaceKey, 'categories', id),
      data: { name: name.slice(0, 80), createdAt: serverTimestamp() },
      merge: false,
    });
    report.categoriesAdded += 1;
  }

  // 3. Functions (deduplicate by case-insensitive name & ID)
  const existingFnIds = new Set();
  const existingFnNames = new Set();
  fnSnap.forEach((d) => {
    existingFnIds.add(d.id);
    if (d.data()?.name) existingFnNames.add(String(d.data().name).toLowerCase());
  });
  for (const fn of sourceStore?.functions || []) {
    const name = String(fn?.name || '').trim();
    if (!name || existingFnNames.has(name.toLowerCase())) continue;
    const id = fn?.id && !existingFnIds.has(fn.id) ? fn.id : generateLocalId('fn');
    existingFnIds.add(id);
    existingFnNames.add(name.toLowerCase());
    ops.push({
      ref: scopedDoc(workspaceKey, 'functions', id),
      data: { name: name.slice(0, 80), createdAt: serverTimestamp() },
      merge: false,
    });
    report.functionsAdded += 1;
  }

  // 4. Expenses (deduplicate by ID and content fingerprint)
  const existingExpIds = new Set();
  const existingExpFingerprints = new Set();
  expSnap.forEach((d) => {
    existingExpIds.add(d.id);
    existingExpFingerprints.add(buildExpenseFingerprint(d.data()));
  });
  const expenseIdMap = new Map();
  for (const rawExp of sourceStore?.expenses || []) {
    const clean = sanitizeExpenseDoc(rawExp);
    if (!clean) continue;
    const origId = rawExp?.id ? String(rawExp.id) : '';
    const fp = buildExpenseFingerprint(clean);
    if ((origId && existingExpIds.has(origId)) || existingExpFingerprints.has(fp)) {
      if (origId) expenseIdMap.set(origId, origId);
      report.expensesSkipped += 1;
      continue;
    }
    const targetId = origId || generateLocalId('exp');
    existingExpIds.add(targetId);
    existingExpFingerprints.add(fp);
    if (origId) expenseIdMap.set(origId, targetId);
    ops.push({
      ref: scopedDoc(workspaceKey, 'expenses', targetId),
      data: { ...clean, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
      merge: false,
    });
    report.expensesAdded += 1;
  }

  // 5. Future Expenses (deduplicate by ID and content fingerprint)
  const existingFutureIds = new Set();
  const existingFutureFingerprints = new Set();
  futureSnap.forEach((d) => {
    existingFutureIds.add(d.id);
    existingFutureFingerprints.add(buildFutureFingerprint(d.data()));
  });
  for (const rawFuture of sourceStore?.futureExpenses || []) {
    const clean = sanitizeFutureDoc(rawFuture);
    if (!clean) continue;
    const origId = rawFuture?.id ? String(rawFuture.id) : '';
    const fp = buildFutureFingerprint(clean);
    if ((origId && existingFutureIds.has(origId)) || existingFutureFingerprints.has(fp)) {
      report.futureSkipped += 1;
      continue;
    }
    const targetId = origId || generateLocalId('fut');
    existingFutureIds.add(targetId);
    existingFutureFingerprints.add(fp);
    ops.push({
      ref: scopedDoc(workspaceKey, 'futureExpenses', targetId),
      data: { ...clean, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
      merge: false,
    });
    report.futureAdded += 1;
  }

  // 6. Installment Payment Records (deduplicate by ID and content fingerprint)
  const existingPayIds = new Set();
  const existingPayFingerprints = new Set();
  paySnap.forEach((d) => {
    existingPayIds.add(d.id);
    existingPayFingerprints.add(buildPaymentFingerprint(d.data()));
  });
  for (const rawPay of sourceStore?.payments || []) {
    const mappedExpenseId = expenseIdMap.get(rawPay?.expenseId) || rawPay?.expenseId;
    const clean = sanitizePaymentDoc({ ...rawPay, expenseId: mappedExpenseId });
    if (!clean) continue;
    const origId = rawPay?.id ? String(rawPay.id) : '';
    const fp = buildPaymentFingerprint(clean);
    if ((origId && existingPayIds.has(origId)) || existingPayFingerprints.has(fp)) {
      report.paymentsSkipped += 1;
      continue;
    }
    const targetId = origId || generateLocalId('pay');
    existingPayIds.add(targetId);
    existingPayFingerprints.add(fp);
    ops.push({
      ref: scopedDoc(workspaceKey, 'payments', targetId),
      data: { ...clean, createdAt: serverTimestamp() },
      merge: false,
    });
    report.paymentsAdded += 1;
  }

  if (ops.length > 0) {
    await commitWriteOpsInChunks(ops);
  }

  return report;
}

/**
 * Safely merges an imported backup snapshot into Local Mode storage (never deletes/duplicates).
 */
export function mergeBackupIntoLocalStore(workspaceKey, sourceStore) {
  const current = readLocalStore(workspaceKey);
  const report = {
    weddingDetailsUpdated: false,
    expensesAdded: 0,
    expensesSkipped: 0,
    futureAdded: 0,
    futureSkipped: 0,
    paymentsAdded: 0,
    paymentsSkipped: 0,
    categoriesAdded: 0,
    functionsAdded: 0,
  };

  const nextDetails = current.weddingDetails
    ? { ...current.weddingDetails }
    : sourceStore.weddingDetails
    ? { ...sourceStore.weddingDetails, id: MAIN_DOC_ID }
    : null;
  if (!current.weddingDetails && sourceStore.weddingDetails) {
    report.weddingDetailsUpdated = true;
  }

  const nextCats = [...(current.categories || [])];
  const catNames = new Set(nextCats.map((c) => String(c.name || '').toLowerCase()));
  for (const cat of sourceStore.categories || []) {
    if (!cat?.name || catNames.has(cat.name.toLowerCase())) continue;
    catNames.add(cat.name.toLowerCase());
    nextCats.push(cat);
    report.categoriesAdded += 1;
  }

  const nextFns = [...(current.functions || [])];
  const fnNames = new Set(nextFns.map((f) => String(f.name || '').toLowerCase()));
  for (const fn of sourceStore.functions || []) {
    if (!fn?.name || fnNames.has(fn.name.toLowerCase())) continue;
    fnNames.add(fn.name.toLowerCase());
    nextFns.push(fn);
    report.functionsAdded += 1;
  }

  const nextExpenses = [...(current.expenses || [])];
  const expIds = new Set(nextExpenses.map((e) => e.id));
  const expFps = new Set(nextExpenses.map(buildExpenseFingerprint));
  for (const exp of sourceStore.expenses || []) {
    const clean = sanitizeExpenseDoc(exp);
    if (!clean) continue;
    const fp = buildExpenseFingerprint(clean);
    if ((exp.id && expIds.has(exp.id)) || expFps.has(fp)) {
      report.expensesSkipped += 1;
      continue;
    }
    const id = exp.id || generateLocalId('exp');
    expIds.add(id);
    expFps.add(fp);
    nextExpenses.push({ ...clean, id });
    report.expensesAdded += 1;
  }

  const nextFuture = [...(current.futureExpenses || [])];
  const futIds = new Set(nextFuture.map((f) => f.id));
  const futFps = new Set(nextFuture.map(buildFutureFingerprint));
  for (const fut of sourceStore.futureExpenses || []) {
    const clean = sanitizeFutureDoc(fut);
    if (!clean) continue;
    const fp = buildFutureFingerprint(clean);
    if ((fut.id && futIds.has(fut.id)) || futFps.has(fp)) {
      report.futureSkipped += 1;
      continue;
    }
    const id = fut.id || generateLocalId('fut');
    futIds.add(id);
    futFps.add(fp);
    nextFuture.push({ ...clean, id });
    report.futureAdded += 1;
  }

  const nextPayments = [...(current.payments || [])];
  const payIds = new Set(nextPayments.map((p) => p.id));
  const payFps = new Set(nextPayments.map(buildPaymentFingerprint));
  for (const pay of sourceStore.payments || []) {
    const clean = sanitizePaymentDoc(pay);
    if (!clean) continue;
    const fp = buildPaymentFingerprint(clean);
    if ((pay.id && payIds.has(pay.id)) || payFps.has(fp)) {
      report.paymentsSkipped += 1;
      continue;
    }
    const id = pay.id || generateLocalId('pay');
    payIds.add(id);
    payFps.add(fp);
    nextPayments.push({ ...clean, id });
    report.paymentsAdded += 1;
  }

  writeLocalStore(workspaceKey, {
    weddingDetails: nextDetails,
    categories: nextCats,
    functions: nextFns,
    expenses: nextExpenses,
    futureExpenses: nextFuture,
    payments: nextPayments,
  });

  return report;
}

/**
 * Downloads a complete JSON backup (including accessToken & workspaceKey) so users
 * can safely move data from localhost localStorage to the deployed Vercel + Firestore site.
 */
export function exportFullBackupJson({
  accessToken,
  workspaceKey,
  weddingDetails,
  expenses = [],
  futureExpenses = [],
  categories = [],
  functions = [],
  payments = [],
}) {
  const payload = {
    format: 'vivahledger-backup',
    version: BACKUP_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    accessToken,
    workspaceKey,
    data: {
      weddingDetails,
      expenses,
      futureExpenses,
      categories,
      functions,
      payments,
    },
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const safeName = (weddingDetails?.weddingName || 'wedding-tracker')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName || 'wedding'}-backup-${new Date()
    .toISOString()
    .slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Parses and validates an uploaded VivahLedger JSON backup file.
 */
export function parseBackupJson(rawText) {
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('The selected file is not valid JSON.');
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup file format.');
  }
  const data = parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;
  if (!Array.isArray(data.expenses) && !Array.isArray(data.futureExpenses) && !data.weddingDetails) {
    throw new Error(
      'This JSON file does not appear to contain VivahLedger wedding tracker data.'
    );
  }
  return {
    accessToken: typeof parsed.accessToken === 'string' ? parsed.accessToken : null,
    workspaceKey: typeof parsed.workspaceKey === 'string' ? parsed.workspaceKey : null,
    data: {
      weddingDetails: data.weddingDetails || null,
      expenses: Array.isArray(data.expenses) ? data.expenses : [],
      futureExpenses: Array.isArray(data.futureExpenses) ? data.futureExpenses : [],
      categories: Array.isArray(data.categories) ? data.categories : [],
      functions: Array.isArray(data.functions) ? data.functions : [],
      payments: Array.isArray(data.payments) ? data.payments : [],
    },
  };
}
