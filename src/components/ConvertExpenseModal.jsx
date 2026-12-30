import { useState, useEffect } from 'react';
import { ArrowRightLeft, TrendingDown, TrendingUp } from 'lucide-react';
import { Modal } from './Modal';
import { PAYMENT_METHODS, PAYMENT_STATUSES } from '../constants/defaults';
import { formatCurrency, parseAmount, getCurrencyMeta } from '../utils/currency';
import { getTodayISO, isValidDateString } from '../utils/date';

export function ConvertExpenseModal({
  open,
  onClose,
  futureItem,
  currency = 'INR',
  onConvert,
}) {
  const currencySymbol = getCurrencyMeta(currency).symbol;

  const [actualAmount, setActualAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(getTodayISO());
  const [paymentStatus, setPaymentStatus] = useState('Paid');
  const [amountPaid, setAmountPaid] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [paidBy, setPaidBy] = useState('');
  const [nextPaymentDate, setNextPaymentDate] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && futureItem) {
      const expected = String(futureItem.expectedAmount ?? '');
      setActualAmount(expected);
      setAmountPaid(expected);
      setPaymentDate(getTodayISO());
      setPaymentStatus('Paid');
      setPaymentMethod('UPI');
      setPaidBy('');
      setNextPaymentDate('');
      setNotes(futureItem.notes || '');
      setError('');
    }
  }, [open, futureItem]);

  if (!futureItem) return null;

  const expectedNum = Number(futureItem.expectedAmount) || 0;
  const actualNum = parseAmount(actualAmount);
  const variance = actualNum - expectedNum;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (actualNum <= 0) {
      setError('Actual amount must be greater than zero.');
      return;
    }
    if (!isValidDateString(paymentDate)) {
      setError('Please enter a valid payment date.');
      return;
    }

    let paidNum = actualNum;
    if (paymentStatus === 'Unpaid') {
      paidNum = 0;
    } else if (paymentStatus === 'Partially Paid') {
      paidNum = parseAmount(amountPaid);
      if (paidNum <= 0) {
        setError('Enter the amount paid, or choose "Unpaid".');
        return;
      }
      if (paidNum > actualNum) {
        setError('Amount paid cannot exceed the actual amount.');
        return;
      }
    }

    setSaving(true);
    try {
      await onConvert(futureItem.id, {
        actualAmount: actualNum,
        paymentDate,
        paymentStatus,
        amountPaid: paidNum,
        paymentMethod,
        paidBy: paidBy.trim(),
        nextPaymentDate: paymentStatus === 'Paid' ? '' : nextPaymentDate,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Conversion failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Convert to Actual Expense"
      subtitle="Moves this planned item into actual expenses and removes it from active future totals."
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl border border-gold/50 bg-cream/70 p-4 space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-maroon-dark">{futureItem.title}</p>
              <p className="text-xs text-ink-muted">
                {futureItem.category} • {futureItem.function}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[11px] uppercase tracking-wide text-ink-soft">
                Planned
              </p>
              <p className="font-semibold text-ink tabular-nums">
                {formatCurrency(expectedNum, currency)}
              </p>
            </div>
          </div>

          {actualNum > 0 && Math.abs(variance) > 0.01 && (
            <div
              className={`mt-2 pt-2 border-t border-border-warm flex items-center gap-1.5 text-xs font-medium ${
                variance < 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {variance < 0 ? (
                <>
                  <TrendingDown className="w-4 h-4" />
                  Saved {formatCurrency(Math.abs(variance), currency)} vs estimate
                </>
              ) : (
                <>
                  <TrendingUp className="w-4 h-4" />
                  {formatCurrency(variance, currency)} over planned estimate
                </>
              )}
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-800">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Actual Amount ({currencySymbol}) <span className="text-rose-600">*</span>
            </label>
            <input
              type="number"
              min="1"
              step="any"
              className="input-warm tabular-nums"
              value={actualAmount}
              onChange={(e) => {
                setActualAmount(e.target.value);
                if (paymentStatus === 'Paid') setAmountPaid(e.target.value);
              }}
              required
            />
          </div>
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
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Payment Status
            </label>
            <select
              className="input-warm"
              value={paymentStatus}
              onChange={(e) => {
                setPaymentStatus(e.target.value);
                if (e.target.value === 'Paid') setAmountPaid(actualAmount);
                if (e.target.value === 'Unpaid') setAmountPaid('0');
              }}
            >
              {PAYMENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Amount Paid ({currencySymbol})
            </label>
            <input
              type="number"
              min="0"
              step="any"
              className="input-warm tabular-nums"
              value={
                paymentStatus === 'Paid'
                  ? actualAmount
                  : paymentStatus === 'Unpaid'
                  ? '0'
                  : amountPaid
              }
              onChange={(e) => setAmountPaid(e.target.value)}
              disabled={paymentStatus !== 'Partially Paid'}
              required={paymentStatus === 'Partially Paid'}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Paid By (optional)
            </label>
            <input
              type="text"
              className="input-warm"
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
              placeholder="e.g., Papa"
            />
          </div>
        </div>

        {paymentStatus !== 'Paid' && (
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Next Payment Due Date (optional)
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
            Notes
          </label>
          <textarea
            rows={2}
            className="input-warm resize-none"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Final bill details..."
          />
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-border-warm">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-border-warm text-sm font-medium text-ink hover:bg-cream transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-maroon text-cream text-sm font-medium hover:bg-maroon-dark transition-colors shadow-sm disabled:opacity-60"
          >
            <ArrowRightLeft className="w-4 h-4" />
            {saving ? 'Converting...' : 'Confirm & Convert'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
