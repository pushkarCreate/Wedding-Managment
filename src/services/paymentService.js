import {
  db,
  isFirebaseConfigured,
  ensureFirebaseSession,
  scopedDoc,
  runTransaction,
  serverTimestamp,
} from '../firebase/firestore';
import {
  derivePaymentStatus,
  getExpensePaidAmount,
  roundMoney,
} from '../utils/calculations';
import { isValidDateString, getTodayISO } from '../utils/date';
import { mutateLocalStore, generateLocalId } from './localStore';

/**
 * Records an additional installment payment against an existing expense.
 * Atomically updates the parent expense's amountPaid and paymentStatus
 * so total actual expenses are NEVER double-counted.
 */
export async function recordInstallmentPayment(workspaceKey, expenseId, paymentData) {
  if (!expenseId) throw new Error('Missing expense ID.');

  const amount = roundMoney(Number(paymentData.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Payment amount must be greater than zero.');
  }

  const paymentDate = paymentData.paymentDate || getTodayISO();
  if (!isValidDateString(paymentDate)) {
    throw new Error('Please enter a valid payment date.');
  }

  const nextPaymentDate = paymentData.nextPaymentDate || '';
  if (nextPaymentDate && !isValidDateString(nextPaymentDate)) {
    throw new Error('Please enter a valid next payment date.');
  }

  const paymentMethod = String(paymentData.paymentMethod || 'UPI').trim() || 'UPI';
  const notes = String(paymentData.notes || '').trim();

  if (isFirebaseConfigured && db) {
    await ensureFirebaseSession();
    const expenseRef = scopedDoc(workspaceKey, 'expenses', expenseId);
    const paymentRef = scopedDoc(
      workspaceKey,
      'payments',
      generateLocalId('pay')
    );

    await runTransaction(db, async (tx) => {
      const expenseSnap = await tx.get(expenseRef);
      if (!expenseSnap.exists()) {
        throw new Error('The linked expense could not be found.');
      }

      const exp = expenseSnap.data();
      const total = Math.max(0, Number(exp.amount) || 0);
      const currentPaid = getExpensePaidAmount(exp);
      const remaining = roundMoney(Math.max(0, total - currentPaid));

      if (remaining <= 0.005) {
        throw new Error('This expense is already fully paid.');
      }
      if (amount > remaining + 0.005) {
        throw new Error(
          `Payment amount cannot exceed the remaining balance of ${remaining}.`
        );
      }

      const nextPaid = roundMoney(Math.min(total, currentPaid + amount));
      const nextStatus = derivePaymentStatus(total, nextPaid);

      tx.set(paymentRef, {
        expenseId,
        amount,
        paymentDate,
        paymentMethod,
        notes,
        createdAt: serverTimestamp(),
      });

      tx.update(expenseRef, {
        amountPaid: nextPaid,
        paymentStatus: nextStatus,
        nextPaymentDate: nextStatus === 'Paid' ? '' : nextPaymentDate,
        updatedAt: serverTimestamp(),
      });
    });

    return paymentRef.id;
  }

  let newPayId = '';
  mutateLocalStore(workspaceKey, (store) => {
    const exp = store.expenses.find((e) => e.id === expenseId);
    if (!exp) throw new Error('The linked expense could not be found.');

    const total = Math.max(0, Number(exp.amount) || 0);
    const currentPaid = getExpensePaidAmount(exp);
    const remaining = roundMoney(Math.max(0, total - currentPaid));

    if (remaining <= 0.005) {
      throw new Error('This expense is already fully paid.');
    }
    if (amount > remaining + 0.005) {
      throw new Error(
        `Payment amount cannot exceed the remaining balance of ${remaining}.`
      );
    }

    const nextPaid = roundMoney(Math.min(total, currentPaid + amount));
    const nextStatus = derivePaymentStatus(total, nextPaid);
    const now = new Date().toISOString();
    newPayId = generateLocalId('pay');

    return {
      ...store,
      payments: [
        {
          id: newPayId,
          expenseId,
          amount,
          paymentDate,
          paymentMethod,
          notes,
          createdAt: now,
        },
        ...store.payments,
      ],
      expenses: store.expenses.map((e) =>
        e.id === expenseId
          ? {
              ...e,
              amountPaid: nextPaid,
              paymentStatus: nextStatus,
              nextPaymentDate: nextStatus === 'Paid' ? '' : nextPaymentDate,
              updatedAt: now,
            }
          : e
      ),
    };
  });

  return newPayId;
}

/**
 * Deletes an installment payment record and decrements the parent expense's paid amount atomically.
 */
export async function deleteInstallmentPayment(workspaceKey, paymentId) {
  if (!paymentId) return;

  if (isFirebaseConfigured && db) {
    await ensureFirebaseSession();
    const paymentRef = scopedDoc(workspaceKey, 'payments', paymentId);

    await runTransaction(db, async (tx) => {
      const paySnap = await tx.get(paymentRef);
      if (!paySnap.exists()) return;
      const payment = paySnap.data();
      const expenseRef = scopedDoc(workspaceKey, 'expenses', payment.expenseId);
      const expSnap = await tx.get(expenseRef);

      tx.delete(paymentRef);

      if (expSnap.exists()) {
        const exp = expSnap.data();
        const total = Math.max(0, Number(exp.amount) || 0);
        const currentPaid = getExpensePaidAmount(exp);
        const nextPaid = roundMoney(
          Math.max(0, currentPaid - (Number(payment.amount) || 0))
        );
        const nextStatus = derivePaymentStatus(total, nextPaid);
        tx.update(expenseRef, {
          amountPaid: nextPaid,
          paymentStatus: nextStatus,
          updatedAt: serverTimestamp(),
        });
      }
    });
    return;
  }

  mutateLocalStore(workspaceKey, (store) => {
    const payment = store.payments.find((p) => p.id === paymentId);
    if (!payment) return store;
    const now = new Date().toISOString();

    return {
      ...store,
      payments: store.payments.filter((p) => p.id !== paymentId),
      expenses: store.expenses.map((exp) => {
        if (exp.id !== payment.expenseId) return exp;
        const total = Math.max(0, Number(exp.amount) || 0);
        const currentPaid = getExpensePaidAmount(exp);
        const nextPaid = roundMoney(
          Math.max(0, currentPaid - (Number(payment.amount) || 0))
        );
        return {
          ...exp,
          amountPaid: nextPaid,
          paymentStatus: derivePaymentStatus(total, nextPaid),
          updatedAt: now,
        };
      }),
    };
  });
}

/**
 * Convenience action to mark an expense as fully paid by recording the exact remaining balance.
 */
export async function markExpenseFullyPaid(
  workspaceKey,
  expense,
  paymentMethod = 'UPI',
  paymentDate = getTodayISO()
) {
  const total = Math.max(0, Number(expense?.amount) || 0);
  const currentPaid = getExpensePaidAmount(expense);
  const remaining = roundMoney(Math.max(0, total - currentPaid));
  if (remaining <= 0.005) return null;

  return recordInstallmentPayment(workspaceKey, expense.id, {
    amount: remaining,
    paymentDate,
    paymentMethod: paymentMethod || expense.paymentMethod || 'UPI',
    notes: 'Marked as fully paid',
  });
}
