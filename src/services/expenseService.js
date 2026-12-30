import {
  db,
  isFirebaseConfigured,
  ensureFirebaseSession,
  scopedCollection,
  scopedDoc,
  getDocs,
  updateDoc,
  writeBatch,
  query,
  where,
  serverTimestamp,
} from '../firebase/firestore';
import { derivePaymentStatus, roundMoney } from '../utils/calculations';
import { isValidDateString, getTodayISO } from '../utils/date';
import { mutateLocalStore, generateLocalId } from './localStore';

function normalizeExpenseInput(data) {
  const title = String(data.title || '').trim();
  if (!title) throw new Error('Expense title is required.');

  const category = String(data.category || '').trim();
  if (!category) throw new Error('Please choose a category.');

  const amount = roundMoney(Number(data.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Amount must be greater than zero.');
  }

  const date = data.date || getTodayISO();
  if (!isValidDateString(date)) {
    throw new Error('Please enter a valid expense date.');
  }

  const fn = String(data.function || 'Other').trim() || 'Other';
  const vendorName = String(data.vendorName || '').trim();
  const paidBy = String(data.paidBy || '').trim();
  const paymentMethod = String(data.paymentMethod || 'UPI').trim() || 'UPI';
  const notes = String(data.notes || '').trim();
  const nextPaymentDate = data.nextPaymentDate || '';

  if (nextPaymentDate && !isValidDateString(nextPaymentDate)) {
    throw new Error('Please enter a valid next payment date.');
  }

  let amountPaid = 0;
  if (data.paymentStatus === 'Paid') {
    amountPaid = amount;
  } else if (data.paymentStatus === 'Unpaid') {
    amountPaid = 0;
  } else {
    const rawPaid = roundMoney(Number(data.amountPaid));
    if (!Number.isFinite(rawPaid) || rawPaid < 0) {
      throw new Error('Amount paid cannot be negative.');
    }
    if (rawPaid > amount + 0.005) {
      throw new Error('Amount paid cannot exceed the total expense amount.');
    }
    amountPaid = Math.min(amount, rawPaid);
  }

  const paymentStatus = derivePaymentStatus(amount, amountPaid);

  return {
    title,
    category,
    amount,
    date,
    function: fn,
    vendorName,
    paidBy,
    paymentStatus,
    paymentMethod,
    amountPaid: roundMoney(amountPaid),
    nextPaymentDate: paymentStatus === 'Paid' ? '' : nextPaymentDate,
    notes,
  };
}

export async function addExpense(workspaceKey, data) {
  const payload = normalizeExpenseInput(data);

  if (isFirebaseConfigured && db) {
    await ensureFirebaseSession();
    const batch = writeBatch(db);
    const expenseRef = scopedDoc(
      workspaceKey,
      'expenses',
      generateLocalId('exp')
    );

    batch.set(expenseRef, {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // If any initial payment was made, log it in the payments subcollection
    // so Payment Tracking shows full installment history without double-counting.
    if (payload.amountPaid > 0) {
      const paymentRef = scopedDoc(
        workspaceKey,
        'payments',
        generateLocalId('pay')
      );
      batch.set(paymentRef, {
        expenseId: expenseRef.id,
        amount: payload.amountPaid,
        paymentDate: payload.date,
        paymentMethod: payload.paymentMethod,
        notes:
          payload.paymentStatus === 'Paid'
            ? 'Full payment'
            : 'Initial advance payment',
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return expenseRef.id;
  }

  const now = new Date().toISOString();
  const expenseId = generateLocalId('exp');
  mutateLocalStore(workspaceKey, (store) => {
    const nextPayments = [...store.payments];
    if (payload.amountPaid > 0) {
      nextPayments.push({
        id: generateLocalId('pay'),
        expenseId,
        amount: payload.amountPaid,
        paymentDate: payload.date,
        paymentMethod: payload.paymentMethod,
        notes:
          payload.paymentStatus === 'Paid'
            ? 'Full payment'
            : 'Initial advance payment',
        createdAt: now,
      });
    }
    return {
      ...store,
      expenses: [
        {
          id: expenseId,
          ...payload,
          createdAt: now,
          updatedAt: now,
        },
        ...store.expenses,
      ],
      payments: nextPayments,
    };
  });
  return expenseId;
}

export async function updateExpense(workspaceKey, expenseId, data) {
  if (!expenseId) throw new Error('Missing expense ID.');
  const payload = normalizeExpenseInput(data);

  if (isFirebaseConfigured && db) {
    await ensureFirebaseSession();
    const ref = scopedDoc(workspaceKey, 'expenses', expenseId);
    await updateDoc(ref, {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    return;
  }

  const now = new Date().toISOString();
  mutateLocalStore(workspaceKey, (store) => ({
    ...store,
    expenses: store.expenses.map((item) =>
      item.id === expenseId
        ? { ...item, ...payload, updatedAt: now }
        : item
    ),
  }));
}

export async function deleteExpense(workspaceKey, expenseId) {
  if (!expenseId) return;

  if (isFirebaseConfigured && db) {
    await ensureFirebaseSession();
    const batch = writeBatch(db);
    batch.delete(scopedDoc(workspaceKey, 'expenses', expenseId));

    const payQuery = query(
      scopedCollection(workspaceKey, 'payments'),
      where('expenseId', '==', expenseId)
    );
    const paySnap = await getDocs(payQuery);
    paySnap.forEach((docSnap) => {
      batch.delete(docSnap.ref);
    });

    await batch.commit();
    return;
  }

  mutateLocalStore(workspaceKey, (store) => ({
    ...store,
    expenses: store.expenses.filter((e) => e.id !== expenseId),
    payments: store.payments.filter((p) => p.expenseId !== expenseId),
  }));
}
