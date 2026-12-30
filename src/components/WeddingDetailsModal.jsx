import { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { CURRENCY_OPTIONS } from '../constants/defaults';
import { parseAmount } from '../utils/currency';

export function WeddingDetailsModal({
  open,
  onClose,
  weddingDetails,
  onSave,
}) {
  const [weddingName, setWeddingName] = useState('');
  const [weddingDate, setWeddingDate] = useState('');
  const [totalBudget, setTotalBudget] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setWeddingName(weddingDetails?.weddingName || '');
      setWeddingDate(weddingDetails?.weddingDate || '');
      setTotalBudget(
        weddingDetails?.totalBudget ? String(weddingDetails.totalBudget) : ''
      );
      setCurrency(weddingDetails?.currency || 'INR');
      setError('');
    }
  }, [open, weddingDetails]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const trimmedName = weddingName.trim();
    if (!trimmedName) {
      setError('Please enter a wedding name.');
      return;
    }
    const parsedBudget = totalBudget === '' ? 0 : parseAmount(totalBudget);
    if (parsedBudget < 0) {
      setError('Budget cannot be negative.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        weddingName: trimmedName,
        weddingDate,
        totalBudget: parsedBudget,
        currency,
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not save wedding details.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit Wedding Details"
      subtitle="Update the celebration title, date, overall budget, and currency."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-800">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-ink mb-1.5">
            Wedding Name <span className="text-rose-600">*</span>
          </label>
          <input
            type="text"
            className="input-warm"
            value={weddingName}
            onChange={(e) => setWeddingName(e.target.value)}
            placeholder="e.g., Aarav & Meera Wedding"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Wedding Date
            </label>
            <input
              type="date"
              className="input-warm"
              value={weddingDate}
              onChange={(e) => setWeddingDate(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Currency
            </label>
            <select
              className="input-warm"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              {CURRENCY_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink mb-1.5">
            Overall Wedding Budget
          </label>
          <input
            type="number"
            min="0"
            step="any"
            className="input-warm tabular-nums"
            value={totalBudget}
            onChange={(e) => setTotalBudget(e.target.value)}
            placeholder="e.g., 2500000"
          />
          <p className="text-[11px] text-ink-soft mt-1">
            You can adjust this anytime or set category-wise budgets in Budget Management.
          </p>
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
            className="px-5 py-2 rounded-xl bg-maroon text-cream text-sm font-medium hover:bg-maroon-dark transition-colors shadow-sm disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Details'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
