import { useState, useEffect } from 'react';
import { WalletCards } from 'lucide-react';
import { Modal } from './Modal';
import { PAYMENT_METHODS } from '../constants/defaults';
import { formatCurrency, parseAmount, getCurrencyMeta } from '../utils/currency';
import {
  getExpensePaidAmount,
  getExpenseRemainingAmount,
} from '../utils/calculations';
import { getTodayISO, isValidDateString } from '../utils/date';

export function PaymentModal({
  open,
  onClose,
  expense,
  currency = 'INR',
  onSubmit,
}) {
  const currencySymbol = getCurrencyMeta(currency).symbol;

  const [amount, setAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(getTodayISO());
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [nextPaymentDate, setNextPaymentDate] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && expense) {
      const remaining = getExpenseRemainingAmount(expense);
      setAmount(remaining > 0 ? String(remaining) : '');
      setPaymentDate(getTodayISO());
      setPaymentMethod(expense.paymentMethod || 'UPI');
      setNextPaymentDate(expense.nextPaymentDate || '');
      setNotes('');
      setError('');
    }
  }, [open, expense]);

  if (!expense) return null;

  const total = Number(expense.amount) || 0;
  const paidSoFar = getExpensePaidAmount(expense);
  const remaining = getExpenseRemainingAmount(expense);
  const entered = parseAmount(amount);
  const projectedBalance = Math.max(0, remaining - (entered > 0 ? entered : 0));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (entered <= 0) {
      setError('Payment amount must be greater than zero.');
      return;
    }
    if (entered > remaining + 0.005) {
      setError(
        `Payment amount cannot exceed the remaining balance of ${formatCurrency(
          remaining,
          currency
        )}.`
      );
      return;
    }
    if (!isValidDateString(paymentDate)) {
      setError('Please enter a valid payment date.');
      return;
    }
    if (nextPaymentDate && !isValidDateString(nextPaymentDate)) {
      setError('Please enter a valid next payment date.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit(expense.id, {
        amount: entered,
        paymentDate,
        paymentMethod,
        nextPaymentDate: projectedBalance > 0.01 ? nextPaymentDate : '',
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not record payment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Record Installment Payment"
      subtitle="Updates the paid balance against the original expense without double-counting."
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl border border-gold/50 bg-cream/70 p-4 space-y-2">
          <div>
            <p className="font-semibold text-maroon-dark">{expense.title}</p>
            {expense.vendorName && (
              <p className="text-xs text-ink-muted">{expense.vendorName}</p>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border-warm text-center">
            <div>
              <p className="text-[10px] uppercase tracking-wide text-ink-soft">
                Total
              </p>
              <p className="text-xs sm:text-sm font-semibold text-ink tabular-nums">
                {formatCurrency(total, currency)}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wide text-ink-soft">
                Paid
              </p>
              <p className="text-xs sm:text-sm font-semibold text-emerald-700 tabular-nums">
                {formatCurrency(paidSoFar, currency)}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wide text-ink-soft">
                Remaining
              </p>
              <p className="text-xs sm:text-sm font-semibold text-rose-700 tabular-nums">
                {formatCurrency(remaining, currency)}
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-800">
            {error}
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-ink">
              Payment Amount ({currencySymbol}) <span className="text-rose-600">*</span>
            </label>
            <button
              type="button"
              onClick={() => setAmount(String(remaining))}
              className="text-[11px] font-medium text-maroon hover:underline"
            >
              Pay full remaining ({formatCurrency(remaining, currency)})
            </button>
          </div>
          <input
            type="number"
            min="1"
            max={remaining}
            step="any"
            className="input-warm tabular-nums"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          {entered > 0 && entered <= remaining + 0.005 && (
            <p className="text-[11px] text-ink-muted mt-1">
              Remaining balance after this payment:{' '}
              <span className="font-semibold text-maroon-dark">
                {formatCurrency(projectedBalance, currency)}
              </span>
              {projectedBalance <= 0.01 && ' (Fully Paid!)'}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Payment Date <span className="text-rose-600">*</span>
            </label>
            <input
              type="date"
              className="input-warm"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Payment Method
            </label>
            <select
              className="input-warm"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        {projectedBalance > 0.01 && (
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Next Payment Date (optional)
            </label>
            <input
              type="date"
              className="input-warm"
              value={nextPaymentDate}
              onChange={(e) => setNextPaymentDate(e.target.value)}
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-ink mb-1.5">
            Notes (optional)
          </label>
          <input
            type="text"
            className="input-warm"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., 2nd installment via UPI, ref #..."
          />
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-border-warm">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-border-warm text-sm font-medium text-ink hover:bg-cream transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-maroon text-cream text-sm font-medium hover:bg-maroon-dark transition-colors shadow-sm disabled:opacity-60"
          >
            <WalletCards className="w-4 h-4" />
            {saving ? 'Saving...' : 'Record Payment'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
