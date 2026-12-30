import { useState, useRef } from 'react';
import {
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Link2,
  Upload,
  FileJson,
  CheckCircle2,
} from 'lucide-react';
import { WeddingMotif, GoldDivider } from './Ornament';
import { extractTokenFromInput } from '../utils/accessToken';
import { parseBackupJson, getStoreSummaryCounts } from '../services/migrationService';
import { formatCurrency } from '../utils/currency';

export function AccessGate({
  onCreateNew,
  onJoinWithToken,
  onRestoreBackup,
  savedToken,
  onResumeSaved,
  isFirebaseLive = false,
}) {
  const [linkInput, setLinkInput] = useState('');
  const [error, setError] = useState('');
  const [weddingName, setWeddingName] = useState('');
  const [weddingDate, setWeddingDate] = useState('');
  const [totalBudget, setTotalBudget] = useState('');
  const [activeTab, setActiveTab] = useState('create'); // 'create' | 'join' | 'restore'
  const [restoring, setRestoring] = useState(false);
  const [pendingBackup, setPendingBackup] = useState(null); // { rawText, parsed, counts, fileName }
  const [overrideLink, setOverrideLink] = useState('');
  const fileInputRef = useRef(null);

  const handleSelectBackupFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setPendingBackup(null);
    setOverrideLink('');
    try {
      const text = await file.text();
      const parsed = parseBackupJson(text);
      const counts = getStoreSummaryCounts(parsed.data);
      const hasValidToken = Boolean(
        parsed.accessToken && extractTokenFromInput(parsed.accessToken)
      );
      setPendingBackup({
        rawText: text,
        parsed,
        counts,
        fileName: file.name,
        hasValidToken,
      });
      setActiveTab('restore');
    } catch (err) {
      setError(err?.message || 'Could not read the selected JSON backup file.');
      setActiveTab('restore');
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingBackup || !onRestoreBackup) return;
    setError('');

    let explicitToken = null;
    if (!pendingBackup.hasValidToken) {
      explicitToken = extractTokenFromInput(overrideLink);
      if (!explicitToken) {
        setError(
          'This backup file does not include a secret key. Please paste your original wedding link or secret key below so no new empty tracker is created.'
        );
        return;
      }
    }

    setRestoring(true);
    try {
      await onRestoreBackup(pendingBackup.rawText, {
        fallbackToken: explicitToken,
      });
    } catch (err) {
      setError(err?.message || 'Could not restore backup file.');
    } finally {
      setRestoring(false);
    }
  };

  const handleCreate = (e) => {
    e.preventDefault();
    setError('');
    onCreateNew({
      weddingName: weddingName.trim() || 'Our Family Wedding',
      weddingDate,
      totalBudget: Math.max(0, Number(totalBudget) || 0),
    });
  };

  const handleJoin = (e) => {
    e.preventDefault();
    setError('');
    const token = extractTokenFromInput(linkInput);
    if (!token) {
      setError(
        'That does not look like a valid family link or access token. Please copy the full link shared by your family.'
      );
      return;
    }
    onJoinWithToken(token);
  };

  return (
    <div className="min-h-screen bg-ivory subtle-motif-bg flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-2xl rounded-3xl bg-white border border-gold/60 shadow-2xl overflow-hidden animate-fade-up">
        {/* Invitation Header Banner */}
        <div className="royal-hero px-6 sm:px-10 py-8 text-center text-cream">
          <div className="relative z-10 flex flex-col items-center">
            <div className="w-14 h-14 rounded-full bg-gold/15 border border-gold/60 flex items-center justify-center mb-3 shadow-md">
              <WeddingMotif className="w-8 h-8 text-gold" />
            </div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-gold-light font-medium">
              Private Family Invitation
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1.5 tracking-tight">
              VivahLedger
            </h1>
            <p className="text-sm text-cream/85 max-w-md mt-2 leading-relaxed">
              Manage every wedding expense, planned budget, vendor advance, and ceremony in one graceful place — shared securely with family.
            </p>
          </div>
        </div>

        <div className="px-6 sm:px-10 py-6 space-y-5">
          {/* Shared hidden file input for Restore Backup buttons */}
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleSelectBackupFile}
            aria-label="Select wedding backup JSON file"
          />

          {/* Clearly Visible Restore Backup Action Above the Fold */}
          {onRestoreBackup && (
            <div className="rounded-2xl border-2 border-gold bg-gradient-to-r from-cream via-gold-soft/70 to-cream px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
              <div className="flex items-start gap-2.5">
                <FileJson className="w-5 h-5 text-maroon shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-maroon-dark leading-tight">
                    Already have wedding expenses saved?
                  </p>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Import your JSON backup to preserve your original link, expenses, budgets, and payments.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={restoring}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-maroon text-cream text-xs sm:text-sm font-semibold hover:bg-maroon-dark transition-colors shadow-sm shrink-0 disabled:opacity-60"
              >
                <Upload className="w-4 h-4 text-gold-light" />
                {restoring ? 'Restoring...' : 'Restore Existing Wedding Backup'}
              </button>
            </div>
          )}

          {savedToken && (
            <div className="rounded-xl border border-gold/50 bg-cream/70 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-maroon-dark font-medium">
                Welcome back! You have a saved wedding tracker on this device.
              </p>
              <button
                type="button"
                onClick={() => onResumeSaved(savedToken)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-maroon/30 bg-white text-maroon text-xs font-semibold hover:bg-cream transition-colors shrink-0"
              >
                Open Saved Ledger <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Mode Tabs */}
          <div className="grid grid-cols-3 p-1 rounded-xl bg-cream border border-border-warm gap-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab('create');
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'create'
                  ? 'bg-maroon text-cream shadow-sm'
                  : 'text-ink-muted hover:text-maroon'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Create New</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('join');
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'join'
                  ? 'bg-maroon text-cream shadow-sm'
                  : 'text-ink-muted hover:text-maroon'
              }`}
            >
              <Link2 className="w-3.5 h-3.5 shrink-0" />
              <span>Family Link</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('restore');
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs font-medium transition-all ${
                activeTab === 'restore'
                  ? 'bg-maroon text-cream shadow-sm'
                  : 'text-ink-muted hover:text-maroon'
              }`}
            >
              <Upload className="w-3.5 h-3.5 shrink-0" />
              <span>Restore Backup</span>
            </button>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          )}

          {activeTab === 'create' && (
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Wedding Name
                </label>
                <input
                  type="text"
                  className="input-warm"
                  value={weddingName}
                  onChange={(e) => setWeddingName(e.target.value)}
                  placeholder="e.g., Sharma & Patel Wedding"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-ink mb-1.5">
                    Wedding Date (optional)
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
                    Overall Budget in ₹ (optional)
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
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-maroon text-cream font-medium text-sm hover:bg-maroon-dark transition-colors shadow-md flex items-center justify-center gap-2"
              >
                Create Private Family Tracker
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {activeTab === 'join' && (
            <form onSubmit={handleJoin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Paste Shared Family Link or Access Code
                </label>
                <textarea
                  rows={3}
                  className="input-warm font-mono text-xs resize-none"
                  value={linkInput}
                  onChange={(e) => setLinkInput(e.target.value)}
                  placeholder="https://wedding-managmenttt.vercel.app/#k=..."
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-maroon text-cream font-medium text-sm hover:bg-maroon-dark transition-colors shadow-md flex items-center justify-center gap-2"
              >
                Open Shared Wedding Ledger
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {activeTab === 'restore' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-dashed border-gold bg-cream/55 p-5 text-center space-y-3">
                <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                  Select your exported <code className="bg-white px-1.5 py-0.5 rounded border border-border-warm">.json</code> backup file from your previous tracker. All existing IDs, expenses, budgets, vendor payments, and your original secret sharing key will be preserved{isFirebaseLive ? ' and saved safely to Firebase Firestore.' : '.'}
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={restoring}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-gold text-maroon-dark text-sm font-semibold hover:bg-gold-soft transition-colors disabled:opacity-60"
                >
                  <Upload className="w-4 h-4 text-maroon" />
                  {pendingBackup ? 'Choose a Different Backup File' : 'Select JSON Backup File'}
                </button>
              </div>

              {pendingBackup && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                    <div className="text-xs sm:text-sm text-emerald-950 flex-1">
                      <p className="font-semibold">
                        Ready to restore: {pendingBackup.counts.weddingName}
                      </p>
                      <p className="text-[11px] text-emerald-800 mt-0.5 break-all">
                        File: {pendingBackup.fileName}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2.5 text-center">
                        <div className="rounded-lg bg-white/80 border border-emerald-200 px-2 py-1.5">
                          <p className="text-[10px] uppercase text-ink-soft">Expenses</p>
                          <p className="font-bold text-maroon-dark">{pendingBackup.counts.expenses}</p>
                        </div>
                        <div className="rounded-lg bg-white/80 border border-emerald-200 px-2 py-1.5">
                          <p className="text-[10px] uppercase text-ink-soft">Planned</p>
                          <p className="font-bold text-ink">{pendingBackup.counts.futureExpenses}</p>
                        </div>
                        <div className="rounded-lg bg-white/80 border border-emerald-200 px-2 py-1.5">
                          <p className="text-[10px] uppercase text-ink-soft">Payments</p>
                          <p className="font-bold text-emerald-700">{pendingBackup.counts.payments}</p>
                        </div>
                        <div className="rounded-lg bg-white/80 border border-emerald-200 px-2 py-1.5">
                          <p className="text-[10px] uppercase text-ink-soft">Budget</p>
                          <p className="font-bold text-ink tabular-nums">
                            {formatCurrency(
                              pendingBackup.counts.totalBudget,
                              pendingBackup.parsed?.data?.weddingDetails?.currency || 'INR',
                              { compact: true }
                            )}
                          </p>
                        </div>
                      </div>
                      <p className="text-[11px] text-emerald-900 mt-2">
                        {pendingBackup.hasValidToken
                          ? 'Original secret sharing key detected and will be preserved.'
                          : 'No secret key was found in this JSON file.'}
                      </p>
                    </div>
                  </div>

                  {!pendingBackup.hasValidToken && (
                    <div>
                      <label className="block text-xs font-semibold text-ink mb-1">
                        Paste Original Family Link or Secret Key
                      </label>
                      <input
                        type="text"
                        className="input-warm font-mono text-xs bg-white"
                        value={overrideLink}
                        onChange={(e) => setOverrideLink(e.target.value)}
                        placeholder="https://.../#k=YOUR_ORIGINAL_SECRET_KEY"
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleConfirmRestore}
                    disabled={restoring}
                    className="w-full py-3 rounded-xl bg-maroon text-cream font-semibold text-sm hover:bg-maroon-dark transition-colors shadow-md flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <Upload className="w-4 h-4 text-gold-light" />
                    {restoring
                      ? isFirebaseLive
                        ? 'Restoring to Firebase Firestore...'
                        : 'Restoring Backup...'
                      : isFirebaseLive
                      ? 'Confirm & Restore to Firebase Firestore'
                      : 'Confirm & Restore Wedding Backup'}
                  </button>
                </div>
              )}
            </div>
          )}

          <GoldDivider />

          <div className="flex items-start gap-2.5 text-xs text-ink-muted">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              No login or passwords required. Every wedding tracker uses a private 256-bit secret link — only family members with the link can access your records. Restoring a backup never deletes or overwrites existing local data.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
