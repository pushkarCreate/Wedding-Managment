import { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';
import { Modal } from './Modal';
import { PRIORITIES } from '../constants/defaults';
import { isValidDateString } from '../utils/date';
import { parseAmount, getCurrencyMeta } from '../utils/currency';

export function FutureExpenseForm({
  open,
  onClose,
  onSubmit,
  initialItem = null,
  categories = [],
  functions = [],
  currency = 'INR',
  onAddCategory,
}) {
  const isEditing = Boolean(initialItem);
  const currencySymbol = getCurrencyMeta(currency).symbol;

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [expectedAmount, setExpectedAmount] = useState('');
  const [expectedDate, setExpectedDate] = useState('');
  const [fn, setFn] = useState('');
  const [vendorName, setVendorName] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [notes, setNotes] = useState('');

  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setShowNewCat(false);
    setNewCatName('');
    if (initialItem) {
      setTitle(initialItem.title || '');
      setCategory(initialItem.category || categories[0] || '');
      setExpectedAmount(String(initialItem.expectedAmount ?? ''));
      setExpectedDate(initialItem.expectedDate || '');
      setFn(initialItem.function || functions[0] || 'Other');
      setVendorName(initialItem.vendorName || '');
      setPriority(initialItem.priority || 'Medium');
      setNotes(initialItem.notes || '');
    } else {
      setTitle('');
      setCategory(categories[0] || 'Miscellaneous');
      setExpectedAmount('');
      setExpectedDate('');
      setFn(functions[0] || 'Wedding Ceremony');
      setVendorName('');
      setPriority('Medium');
      setNotes('');
    }
  }, [open, initialItem, categories, functions]);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!title.trim()) {
      setError('Please enter a planned expense title.');
      return;
    }
    const parsedAmount = parseAmount(expectedAmount);
    if (parsedAmount <= 0) {
      setError('Expected amount must be greater than zero.');
      return;
    }
    if (expectedDate && !isValidDateString(expectedDate)) {
      setError('Please enter a valid expected date.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        title: title.trim(),
        category,
        expectedAmount: parsedAmount,
        expectedDate,
        function: fn || 'Other',
        vendorName: vendorName.trim(),
        priority,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not save planned expense.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Planned Expense' : 'Add Future Expense'}
      subtitle="Plan upcoming wedding costs before you spend them. Convert anytime when paid."
      maxWidth="max-w-xl"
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
            placeholder="e.g., Bridal Lehenga Shopping"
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
                  <Plus className="w-3 h-3" /> New
                </button>
              )}
            </div>
            {showNewCat ? (
              <div className="flex gap-1.5">
                <input
                  type="text"
                  className="input-warm py-2 text-xs"
                  placeholder="Custom category"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                />
                <button
                  type="button"
                  onClick={handleQuickAddCategory}
                  className="px-3 py-2 rounded-lg bg-maroon text-cream text-xs font-medium"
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
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Wedding Function
            </label>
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
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Expected Amount ({currencySymbol}) <span className="text-rose-600">*</span>
            </label>
            <input
              type="number"
              min="1"
              step="any"
              className="input-warm tabular-nums"
              value={expectedAmount}
              onChange={(e) => setExpectedAmount(e.target.value)}
              placeholder="e.g., 50000"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Expected Date
            </label>
            <input
              type="date"
              className="input-warm"
              value={expectedDate}
              onChange={(e) => setExpectedDate(e.target.value)}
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
              placeholder="e.g., Sabyasachi / Local Boutique"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Priority
            </label>
            <select
              className="input-warm"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink mb-1.5">
            Notes (optional)
          </label>
          <textarea
            rows={2}
            className="input-warm resize-none"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Estimated details, shortlisted vendors, family notes..."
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
              ? 'Update Planned Expense'
              : 'Add Planned Expense'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
