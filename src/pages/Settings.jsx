import { useState, useEffect, useRef } from 'react';
import {
  Save,
  Plus,
  Trash2,
  Share2,
  AlertTriangle,
  ShieldCheck,
  Cloud,
  HardDrive,
  Download,
  Upload,
  CloudUpload,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { CURRENCY_OPTIONS } from '../constants/defaults';
import { parseAmount } from '../utils/currency';
import { missingFirebaseVars } from '../firebase/config';

export function Settings({
  weddingDetails,
  categories = [],
  functions = [],
  isFirebaseLive,
  localBackupInfo,
  onMigrateLocalToFirestore,
  onExportBackupJson,
  onImportBackupJson,
  onSaveDetails,
  onAddCategory,
  onDeleteCategory,
  onAddFunction,
  onDeleteFunction,
  onOpenShare,
  onResetWorkspace,
}) {
  const [weddingName, setWeddingName] = useState('');
  const [weddingDate, setWeddingDate] = useState('');
  const [totalBudget, setTotalBudget] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [saving, setSaving] = useState(false);

  const [newCategory, setNewCategory] = useState('');
  const [newFunction, setNewFunction] = useState('');
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [migrationMessage, setMigrationMessage] = useState('');
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    setWeddingName(weddingDetails?.weddingName || '');
    setWeddingDate(weddingDetails?.weddingDate || '');
    setTotalBudget(
      weddingDetails?.totalBudget ? String(weddingDetails.totalBudget) : ''
    );
    setCurrency(weddingDetails?.currency || 'INR');
  }, [weddingDetails]);

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    setError('');
    if (!weddingName.trim()) {
      setError('Wedding name cannot be empty.');
      return;
    }
    setSaving(true);
    try {
      await onSaveDetails({
        weddingName: weddingName.trim(),
        weddingDate,
        totalBudget: Math.max(0, parseAmount(totalBudget)),
        currency,
      });
    } catch (err) {
      setError(err?.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCat = async (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    setError('');
    try {
      await onAddCategory(newCategory.trim());
      setNewCategory('');
    } catch (err) {
      setError(err?.message || 'Could not add category.');
    }
  };

  const handleAddFn = async (e) => {
    e.preventDefault();
    if (!newFunction.trim()) return;
    setError('');
    try {
      await onAddFunction(newFunction.trim());
      setNewFunction('');
    } catch (err) {
      setError(err?.message || 'Could not add wedding function.');
    }
  };

  const handleConfirmReset = async () => {
    setResetting(true);
    try {
      await onResetWorkspace();
      setResetOpen(false);
    } finally {
      setResetting(false);
    }
  };

  const handleMigrateClick = async () => {
    setError('');
    setMigrationMessage('');
    setMigrating(true);
    try {
      const msg = await onMigrateLocalToFirestore?.();
      if (msg) setMigrationMessage(msg);
    } catch (err) {
      setError(err?.message || 'Migration failed. Your local data was NOT deleted.');
    } finally {
      setMigrating(false);
    }
  };

  const handleImportFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setMigrationMessage('');
    setMigrating(true);
    try {
      const text = await file.text();
      const msg = await onImportBackupJson?.(text);
      if (msg) setMigrationMessage(msg);
    } catch (err) {
      setError(err?.message || 'Could not import backup file.');
    } finally {
      setMigrating(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-up max-w-5xl">
      <div>
        <h2 className="font-display text-2xl font-bold text-maroon-dark">
          Settings
        </h2>
        <p className="text-sm text-ink-muted">
          Personalize your wedding details, custom categories, functions, and family sharing link.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Wedding Details Form */}
      <form
        onSubmit={handleSaveDetails}
        className="wedding-card p-5 sm:p-6 space-y-4"
      >
        <h3 className="font-display text-lg font-semibold text-maroon-dark">
          Wedding Information
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Wedding Name
            </label>
            <input
              type="text"
              className="input-warm"
              value={weddingName}
              onChange={(e) => setWeddingName(e.target.value)}
              required
            />
          </div>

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
              {CURRENCY_OPTIONS.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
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
          </div>
        </div>
        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-maroon text-cream text-sm font-medium hover:bg-maroon-dark transition-colors shadow-sm disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Wedding Details'}
          </button>
        </div>
      </form>

      {/* Sync & Family Access */}
      <div className="wedding-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {isFirebaseLive ? (
                <Cloud className="w-5 h-5 text-emerald-700" />
              ) : (
                <HardDrive className="w-5 h-5 text-gold-dark" />
              )}
              <h3 className="font-display text-lg font-semibold text-maroon-dark">
                {isFirebaseLive
                  ? 'Firebase Firestore Connected'
                  : 'Running in Local Mode (Browser Storage)'}
              </h3>
            </div>
            <p className="text-xs text-ink-muted max-w-xl leading-relaxed flex items-start gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              {isFirebaseLive
                ? 'Real-time multi-device sync is active behind your private 256-bit shared family link.'
                : 'Your data is safely saved in this browser only. Add real Firebase credentials to .env (local) and Vercel Environment Variables to sync across all family phones.'}
            </p>
            {!isFirebaseLive && missingFirebaseVars.length > 0 && (
              <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mt-2">
                Missing / placeholder variables:{' '}
                <code className="font-mono">{missingFirebaseVars.join(', ')}</code>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onOpenShare}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gold/60 bg-cream text-maroon-dark text-sm font-medium hover:bg-gold-soft transition-colors shrink-0"
          >
            <Share2 className="w-4 h-4 text-gold-dark" />
            Manage Share Link
          </button>
        </div>

        {/* Safe Backup & Cloud Migration Controls */}
        <div className="pt-4 border-t border-border-warm space-y-3">
          <div>
            <h4 className="font-display text-base font-semibold text-maroon-dark">
              Backup & Safe Cloud Migration
            </h4>
            <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">
              Export a full JSON backup from localhost or migrate existing local expenses into Firestore safely. Original local data is never deleted and duplicates are automatically skipped.
            </p>
          </div>

          {migrationMessage && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-900">
              {migrationMessage}
            </div>
          )}

          {isFirebaseLive && localBackupInfo && (
            <div className="rounded-xl bg-cream border border-gold/60 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-maroon-dark">
                <p className="font-semibold">
                  Local data found on this browser for this tracker
                </p>
                <p className="text-ink-muted mt-0.5">
                  {localBackupInfo.counts.expenses} expenses,{' '}
                  {localBackupInfo.counts.futureExpenses} planned items,{' '}
                  {localBackupInfo.counts.payments} payments.
                </p>
              </div>
              <button
                type="button"
                onClick={handleMigrateClick}
                disabled={migrating}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-maroon text-cream text-xs font-medium hover:bg-maroon-dark transition-colors disabled:opacity-60 shrink-0"
              >
                <CloudUpload className="w-4 h-4" />
                {migrating ? 'Migrating...' : 'Migrate to Firestore'}
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onExportBackupJson}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border-warm bg-white text-ink text-xs font-medium hover:bg-cream transition-colors"
            >
              <Download className="w-4 h-4 text-maroon" />
              Export Full Backup (JSON)
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={migrating}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border-warm bg-white text-ink text-xs font-medium hover:bg-cream transition-colors disabled:opacity-60"
            >
              <Upload className="w-4 h-4 text-gold-dark" />
              {migrating ? 'Importing...' : 'Import / Restore Backup (JSON)'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImportFileChange}
            />
          </div>
        </div>
      </div>

      {/* Categories & Functions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="wedding-card p-5 sm:p-6 space-y-4">
          <h3 className="font-display text-lg font-semibold text-maroon-dark">
            Expense Categories ({categories.length})
          </h3>
          <form onSubmit={handleAddCat} className="flex gap-2">
            <input
              type="text"
              className="input-warm flex-1"
              placeholder="Add custom category..."
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
            />
            <button
              type="submit"
              disabled={!newCategory.trim()}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-maroon text-cream text-sm font-medium hover:bg-maroon-dark disabled:opacity-50"
            >
              <Plus className="w-4 h-4" /> Add
            </button>
          </form>
          <ul className="max-h-72 overflow-y-auto divide-y divide-border-warm/60 border border-border-warm rounded-xl">
            {categories.map((cat) => (
              <li
                key={cat.id}
                className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-sm"
              >
                <span className="truncate">{cat.name}</span>
                {categories.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteCategory(cat)}
                    className="p-1 rounded-lg text-ink-soft hover:text-rose-700 hover:bg-rose-50 transition-colors"
                    aria-label={`Remove category ${cat.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div className="wedding-card p-5 sm:p-6 space-y-4">
          <h3 className="font-display text-lg font-semibold text-maroon-dark">
            Wedding Functions ({functions.length})
          </h3>
          <form onSubmit={handleAddFn} className="flex gap-2">
            <input
              type="text"
              className="input-warm flex-1"
              placeholder="e.g., Engagement, Tilak, Vidaai"
              value={newFunction}
              onChange={(e) => setNewFunction(e.target.value)}
            />
            <button
              type="submit"
              disabled={!newFunction.trim()}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-maroon text-cream text-sm font-medium hover:bg-maroon-dark disabled:opacity-50"
            >
              <Plus className="w-4 h-4" /> Add
            </button>
          </form>
          <ul className="max-h-72 overflow-y-auto divide-y divide-border-warm/60 border border-border-warm rounded-xl">
            {functions.map((fn) => (
              <li
                key={fn.id}
                className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-sm"
              >
                <span className="truncate">{fn.name}</span>
                {functions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteFunction(fn)}
                    className="p-1 rounded-lg text-ink-soft hover:text-rose-700 hover:bg-rose-50 transition-colors"
                    aria-label={`Remove function ${fn.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="rounded-2xl border border-rose-300 bg-rose-50/70 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-display text-lg font-semibold text-rose-900">
              Reset All Expense Data
            </h3>
            <p className="text-xs text-rose-800/85 mt-0.5 leading-relaxed">
              Permanently deletes all actual expenses, future planned expenses, payment histories, and budgets in this wedding tracker. Categories and functions will be kept.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setResetOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-rose-700 text-white text-sm font-medium hover:bg-rose-800 transition-colors shrink-0"
        >
          Reset Data
        </button>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={handleConfirmReset}
        title="Reset All Wedding Data?"
        message="This will permanently erase every expense, planned item, payment installment, and budget allocation in this family tracker. This action cannot be undone."
        confirmLabel="Yes, Reset Everything"
        requireText="RESET"
        loading={resetting}
      />
    </div>
  );
}
