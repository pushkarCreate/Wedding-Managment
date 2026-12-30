import {
  db,
  isFirebaseConfigured,
  ensureFirebaseSession,
  scopedDoc,
  addDoc,
  scopedCollection,
  updateDoc,
  deleteDoc,
  runTransaction,
  serverTimestamp,
} from '../firebase/firestore';
import { derivePaymentStatus, roundMoney } from '../utils/calculations';
import { isValidDateString, getTodayISO } from '../utils/date';
import { mutateLocalStore, generateLocalId } from './localStore';

function normalizeFutureExpenseInput(data) {
  const title = String(data.title || '').trim();
  if (!title) throw new Error('Expense title is required.');

  const category = String(data.category || '').trim();
  if (!category) throw new Error('Please choose a category.');

  const expectedAmount = roundMoney(Number(data.expectedAmount));
  if (!Number.isFinite(expectedAmount) || expectedAmount <= 0) {
    throw new Error('Expected amount must be greater than zero.');
  }

  const expectedDate = data.expectedDate || '';
  if (expectedDate && !isValidDateString(expectedDate)) {
    throw new Error('Please enter a valid expected date.');
  }

  const fn = String(data.function || 'Other').trim() || 'Other';
  const vendorName = String(data.vendorName || '').trim();
  const priority = ['High', 'Medium', 'Low'].includes(data.priority)
    ? data.priority
    : 'Medium';
  const notes = String(data.notes || '').trim();

  return {
    title,
    category,
    expectedAmount,
    expectedDate,
    function: fn,
    vendorName,
    priority,
    notes,
  };
}

export async function addFutureExpense(workspaceKey, data) {
  const payload = normalizeFutureExpenseInput(data);

  if (isFirebaseConfigured && db) {
    await ensureFirebaseSession();
    const docRef = await addDoc(
      scopedCollection(workspaceKey, 'futureExpenses'),
      {
        ...payload,
        status: 'Planned',
        convertedExpenseId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }
    );
    return docRef.id;
  }

  const id = generateLocalId('fut');
  const now = new Date().toISOString();
  mutateLocalStore(workspaceKey, (store) => ({
    ...store,
    futureExpenses: [
      {
        id,
        ...payload,
        status: 'Planned',
        convertedExpenseId: '',
        createdAt: now,
        updatedAt: now,
      },
      ...store.futureExpenses,
    ],
  }));
  return id;
}

export async function updateFutureExpense(workspaceKey, futureId, data) {
  if (!futureId) throw new Error('Missing future expense ID.');
  const payload = normalizeFutureExpenseInput(data);

  if (isFirebaseConfigured && db) {
    await ensureFirebaseSession();
    const ref = scopedDoc(workspaceKey, 'futureExpenses', futureId);
    await updateDoc(ref, {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    return;
  }

  const now = new Date().toISOString();
  mutateLocalStore(workspaceKey, (store) => ({
    ...store,
    futureExpenses: store.futureExpenses.map((item) =>
      item.id === futureId ? { ...item, ...payload, updatedAt: now } : item
    ),
  }));
}

export async function deleteFutureExpense(workspaceKey, futureId) {
  if (!futureId) return;
  if (isFirebaseConfigured && db) {
    await ensureFirebaseSession();
    await deleteDoc(scopedDoc(workspaceKey, 'futureExpenses', futureId));
    return;
  }

  mutateLocalStore(workspaceKey, (store) => ({
    ...store,
    futureExpenses: store.futureExpenses.filter((item) => item.id !== futureId),
  }));
}

/**
 * Atomically converts a planned future expense into an actual expense.
 * Guards against duplicate conversions and double-counting using a Firestore transaction.
 */
export async function convertFutureToActual(workspaceKey, futureId, conversionData) {
  if (!futureId) throw new Error('Missing future expense ID.');

  const actualAmount = roundMoney(Number(conversionData.actualAmount));
  if (!Number.isFinite(actualAmount) || actualAmount <= 0) {
    throw new Error('Actual amount must be greater than zero.');
  }

  const paymentDate = conversionData.paymentDate || getTodayISO();
  if (!isValidDateString(paymentDate)) {
    throw new Error('Please enter a valid payment date.');
  }

  let amountPaid = 0;
  if (conversionData.paymentStatus === 'Paid') {
    amountPaid = actualAmount;
  } else if (conversionData.paymentStatus === 'Unpaid') {
    amountPaid = 0;
  } else {
    const rawPaid = roundMoney(Number(conversionData.amountPaid));
    if (!Number.isFinite(rawPaid) || rawPaid < 0) {
      throw new Error('Amount paid cannot be negative.');
    }
    if (rawPaid > actualAmount + 0.005) {
      throw new Error('Amount paid cannot exceed the actual expense amount.');
    }
    amountPaid = Math.min(actualAmount, rawPaid);
  }

  const paymentStatus = derivePaymentStatus(actualAmount, amountPaid);
  const paymentMethod = String(conversionData.paymentMethod || 'UPI').trim() || 'UPI';
  const paidBy = String(conversionData.paidBy || '').trim();
  const nextPaymentDate =
    paymentStatus === 'Paid' ? '' : conversionData.nextPaymentDate || '';

  if (nextPaymentDate && !isValidDateString(nextPaymentDate)) {
    throw new Error('Please enter a valid next payment date.');
  }

  if (isFirebaseConfigured && db) {
    await ensureFirebaseSession();
    const futureRef = scopedDoc(workspaceKey, 'futureExpenses', futureId);
    const expenseRef = scopedDoc(
      workspaceKey,
      'expenses',
      generateLocalId('exp')
    );

    await runTransaction(db, async (tx) => {
      const futureSnap = await tx.get(futureRef);
      if (!futureSnap.exists()) {
        throw new Error('This planned expense no longer exists.');
      }
      const future = futureSnap.data();
      if (future.status === 'Converted') {
        throw new Error(
          'This planned expense has already been converted to an actual expense.'
        );
      }

      const notes = String(conversionData.notes ?? future.notes ?? '').trim();

      tx.set(expenseRef, {
        title: future.title,
        category: future.category,
        amount: actualAmount,
        date: paymentDate,
        function: future.function || 'Other',
        vendorName: future.vendorName || '',
        paidBy,
        paymentStatus,
        paymentMethod,
        amountPaid,
        nextPaymentDate,
        notes,
        sourceFutureExpenseId: futureId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (amountPaid > 0) {
        const paymentRef = scopedDoc(
          workspaceKey,
          'payments',
          generateLocalId('pay')
        );
        tx.set(paymentRef, {
          expenseId: expenseRef.id,
          amount: amountPaid,
          paymentDate,
          paymentMethod,
          notes:
            paymentStatus === 'Paid'
              ? 'Full payment on conversion'
              : 'Initial payment on conversion',
          createdAt: serverTimestamp(),
        });
      }

      tx.update(futureRef, {
        status: 'Converted',
        convertedExpenseId: expenseRef.id,
        actualAmount,
        convertedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    return expenseRef.id;
  }

  // Local atomic equivalent
  let createdId = '';
  mutateLocalStore(workspaceKey, (store) => {
    const target = store.futureExpenses.find((f) => f.id === futureId);
    if (!target) {
      throw new Error('This planned expense no longer exists.');
    }
    if (target.status === 'Converted') {
      throw new Error(
        'This planned expense has already been converted to an actual expense.'
      );
    }

    const now = new Date().toISOString();
    createdId = generateLocalId('exp');
    const notes = String(conversionData.notes ?? target.notes ?? '').trim();

    const newExpense = {
      id: createdId,
      title: target.title,
      category: target.category,
      amount: actualAmount,
      date: paymentDate,
      function: target.function || 'Other',
      vendorName: target.vendorName || '',
      paidBy,
      paymentStatus,
      paymentMethod,
      amountPaid,
      nextPaymentDate,
      notes,
      sourceFutureExpenseId: futureId,
      createdAt: now,
      updatedAt: now,
    };

    const nextPayments = [...store.payments];
    if (amountPaid > 0) {
      nextPayments.push({
        id: generateLocalId('pay'),
        expenseId: createdId,
        amount: amountPaid,
        paymentDate,
        paymentMethod,
        notes:
          paymentStatus === 'Paid'
            ? 'Full payment on conversion'
            : 'Initial payment on conversion',
        createdAt: now,
      });
    }

    return {
      ...store,
      expenses: [newExpense, ...store.expenses],
      payments: nextPayments,
      futureExpenses: store.futureExpenses.map((f) =>
        f.id === futureId
          ? {
              ...f,
              status: 'Converted',
              convertedExpenseId: createdId,
              actualAmount,
              convertedAt: now,
              updatedAt: now,
            }
          : f
      ),
    };
  });

  return createdId;
}
