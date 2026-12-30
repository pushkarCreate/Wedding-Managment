import { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';
import { Modal } from './Modal';
import { PAYMENT_METHODS, PAYMENT_STATUSES } from '../constants/defaults';
import { getTodayISO, isValidDateString } from '../utils/date';
import { parseAmount, getCurrencyMeta } from '../utils/currency';
import { getExpensePaidAmount } from '../utils/calculations';

export function ExpenseForm({
  open,
  onClose,
  onSubmit,
  initialExpense = null,
  categories = [],
  functions = [],
  currency = 'INR',
  onAddCategory,
  onAddFunction,
  defaultFunction = '',
}) {
  const isEditing = Boolean(initialExpense);
  const currencySymbol = getCurrencyMeta(currency).symbol;

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [fn, setFn] = useState('');
  const [vendorName, setVendorName] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('Paid');
  const [amountPaid, setAmountPaid] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [nextPaymentDate, setNextPaymentDate] = useState('');
  const [notes, setNotes] = useState('');

  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [showNewFn, setShowNewFn] = useState(false);
  const [newFnName, setNewFnName] = useState('');

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setShowNewCat(false);
    setNewCatName('');
    setShowNewFn(false);
    setNewFnName('');

    if (initialExpense) {
      setTitle(initialExpense.title || '');
      setCategory(initialExpense.category || categories[0] || '');
      setAmount(String(initialExpense.amount ?? ''));
      setDate(initialExpense.date || getTodayISO());
      setFn(initialExpense.function || functions[0] || 'Other');
      setVendorName(initialExpense.vendorName || '');
      setPaidBy(initialExpense.paidBy || '');
      setPaymentStatus(initialExpense.paymentStatus || 'Paid');
      setAmountPaid(String(getExpensePaidAmount(initialExpense)));
      setPaymentMethod(initialExpense.paymentMethod || 'UPI');
      setNextPaymentDate(initialExpense.nextPaymentDate || '');
      setNotes(initialExpense.notes || '');
    } else {
      setTitle('');
      setCategory(categories[0] || 'Miscellaneous');
      setAmount('');
      setDate(getTodayISO());
      setFn(defaultFunction || functions[0] || 'Wedding Ceremony');
      setVendorName('');
      setPaidBy('');
      setPaymentStatus('Paid');
      setAmountPaid('');
      setPaymentMethod('UPI');
      setNextPaymentDate('');
      setNotes('');
    }
  }, [open, initialExpense, categories, functions, defaultFunction]);

  const handleQuickAddCategory = async () => {
    const trimmed = newCatName.trim();
    if (!trimmed) return;
    try {
      await onAddCategory?.(trimmed);
      setCategory(trimmed);
      setNewCatName('');
      setShowNewCat(false);
    } catch (err) {
      setError(err?.message || 'Could not create category.');
    }
  };

  const handleQuickAddFunction = async () => {
    const trimmed = newFnName.trim();
    if (!trimmed) return;
    try {
      await onAddFunction?.(trimmed);
      setFn(trimmed);
      setNewFnName('');
      setShowNewFn(false);
    } catch (err) {
      setError(err?.message || 'Could not create function.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Please enter an expense title.');
      return;
    }
    const parsedAmount = parseAmount(amount);
    if (parsedAmount <= 0) {
      setError('Amount must be greater than zero.');
      return;
    }
    if (!isValidDateString(date)) {
      setError('Please enter a valid expense date.');
      return;
    }

    let parsedPaid = parsedAmount;
    if (paymentStatus === 'Unpaid') {
      parsedPaid = 0;
    } else if (paymentStatus === 'Partially Paid') {
      parsedPaid = parseAmount(amountPaid);
      if (parsedPaid < 0) {
        setError('Amount paid cannot be negative.');
        return;
      }
      if (parsedPaid > parsedAmount) {
        setError('Amount paid cannot exceed the total expense amount.');
        return;
      }
      if (parsedPaid === 0) {
        setError('Enter the advance amount paid, or select "Unpaid".');
        return;
      }
    }

    if (nextPaymentDate && !isValidDateString(nextPaymentDate)) {
      setError('Please enter a valid next payment date.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        title: title.trim(),
        category,
        amount: parsedAmount,
        date,
        function: fn || 'Other',
        vendorName: vendorName.trim(),
        paidBy: paidBy.trim(),
        paymentStatus,
        amountPaid: parsedPaid,
        paymentMethod,
        nextPaymentDate: paymentStatus === 'Paid' ? '' : nextPaymentDate,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not save expense.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Expense' : 'Add New Expense'}
      subtitle={
        isEditing
          ? 'Update this wedding transaction. Dashboard totals recalculate automatically.'
          : 'Record an actual wedding expense or vendor booking.'
      }
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-800">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-ink mb-1.5">
            Expense Title <span className="text-rose-600">*</span>
          </label>
          <input
            type="text"
            className="input-warm"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Royal Palace Banquet Hall Booking"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-ink">
                Category <span className="text-rose-600">*</span>
              </label>
              {onAddCategory && (
                <button
                  type="button"
                  onClick={() => setShowNewCat((v) => !v)}
                  className="text-[11px] font-medium text-maroon hover:underline inline-flex items-center gap-0.5"
                >
                  <Plus className="w-3 h-3" /> New Category
                </button>
              )}
            </div>
            {showNewCat ? (
              <div className="flex gap-1.5">
                <input
                  type="text"
                  className="input-warm py-2 text-xs"
                  placeholder="Custom category name"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                />
                <button
                  type="button"
                  onClick={handleQuickAddCategory}
                  className="px-3 py-2 rounded-lg bg-maroon text-cream text-xs font-medium shrink-0"
                >
                  Add
                </button>
              </div>
            ) : (
              <select
                className="input-warm"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-ink">
                Wedding Function
              </label>
              {onAddFunction && (
                <button
                  type="button"
                  onClick={() => setShowNewFn((v) => !v)}
                  className="text-[11px] font-medium text-maroon hover:underline inline-flex items-center gap-0.5"
                >
                  <Plus className="w-3 h-3" /> New Function
                </button>
              )}
            </div>
            {showNewFn ? (
              <div className="flex gap-1.5">
                <input
                  type="text"
                  className="input-warm py-2 text-xs"
                  placeholder="e.g., Engagement"
                  value={newFnName}
                  onChange={(e) => setNewFnName(e.target.value)}
                />
                <button
                  type="button"
                  onClick={handleQuickAddFunction}
                  className="px-3 py-2 rounded-lg bg-maroon text-cream text-xs font-medium shrink-0"
                >
                  Add
                </button>
              </div>
            ) : (
              <select
                className="input-warm"
                value={fn}
                onChange={(e) => setFn(e.target.value)}
              >
                {functions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Total Amount ({currencySymbol}) <span className="text-rose-600">*</span>
            </label>
            <input
              type="number"
              min="1"
              step="any"
              className="input-warm tabular-nums"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g., 100000"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Expense Date <span className="text-rose-600">*</span>
            </label>
            <input
              type="date"
              className="input-warm"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Vendor Name (optional)
            </label>
            <input
              type="text"
              className="input-warm"
              value={vendorName}
              onChange={(e) => setVendorName(e.target.value)}
              placeholder="e.g., Shahi Caterers"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Paid By (Family Member)
            </label>
            <input
              type="text"
              className="input-warm"
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
              placeholder="e.g., Papa, Mummy, Bride's side"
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
              onChange={(e) => setPaymentStatus(e.target.value)}
            >
              {PAYMENT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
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
              {PAYMENT_METHODS.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </div>
        </div>

        {paymentStatus !== 'Paid' && (
          <div className="rounded-xl border border-gold/50 bg-cream/60 p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {paymentStatus === 'Partially Paid' && (
              <div>
                <label className="block text-xs font-semibold text-maroon-dark mb-1.5">
                  Amount Paid So Far ({currencySymbol}) <span className="text-rose-600">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="input-warm tabular-nums"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  placeholder="e.g., 40000"
                  required
                />
              </div>
            )}
            <div className={paymentStatus === 'Unpaid' ? 'sm:col-span-2' : ''}>
              <label className="block text-xs font-semibold text-maroon-dark mb-1.5">
                Next Payment Due Date (optional)
              </label>
              <input
                type="date"
                className="input-warm"
                value={nextPaymentDate}
                onChange={(e) => setNextPaymentDate(e.target.value)}
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-ink mb-1.5">
            Notes (optional)
          </label>
          <textarea
            rows={2}
            className="input-warm resize-none"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Receipt number, agreement terms, reminders..."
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
            className="px-6 py-2.5 rounded-xl bg-maroon text-cream text-sm font-medium hover:bg-maroon-dark transition-colors shadow-sm disabled:opacity-60"
          >
            {saving
              ? 'Saving...'
              : isEditing
              ? 'Update Expense'
              : 'Save Expense'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
