import { useState, useRef } from 'react';
import { ShieldCheck, ArrowRight, Sparkles, Link2, Upload } from 'lucide-react';
import { WeddingMotif, GoldDivider } from './Ornament';
import { extractTokenFromInput } from '../utils/accessToken';

export function AccessGate({
  onCreateNew,
  onJoinWithToken,
  onRestoreBackup,
  savedToken,
  onResumeSaved,
}) {
  const [linkInput, setLinkInput] = useState('');
  const [error, setError] = useState('');
  const [weddingName, setWeddingName] = useState('');
  const [weddingDate, setWeddingDate] = useState('');
  const [totalBudget, setTotalBudget] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(true);
  const [restoring, setRestoring] = useState(false);
  const fileInputRef = useRef(null);

  const handleRestoreFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onRestoreBackup) return;
    setError('');
    setRestoring(true);
    try {
      const text = await file.text();
      await onRestoreBackup(text);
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

        <div className="px-6 sm:px-10 py-7 space-y-6">
          {savedToken && (
            <div className="rounded-xl border border-gold/50 bg-cream px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-maroon-dark font-medium">
                Welcome back! You have a saved wedding tracker on this device.
              </p>
              <button
                type="button"
                onClick={() => onResumeSaved(savedToken)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-maroon text-cream text-xs font-medium hover:bg-maroon-dark transition-colors shrink-0"
              >
                Open Saved Ledger <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-cream border border-border-warm">
            <button
              type="button"
              onClick={() => {
                setShowCreateForm(true);
                setError('');
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                showCreateForm
                  ? 'bg-maroon text-cream shadow-sm'
                  : 'text-ink-muted hover:text-maroon'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              Create New Tracker
            </button>
            <button
              type="button"
              onClick={() => {
                setShowCreateForm(false);
                setError('');
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                !showCreateForm
                  ? 'bg-maroon text-cream shadow-sm'
                  : 'text-ink-muted hover:text-maroon'
              }`}
            >
              <Link2 className="w-4 h-4" />
              Open Family Link
            </button>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          )}

          {showCreateForm ? (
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
          ) : (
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
                  placeholder="https://your-site.vercel.app/#k=..."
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

          <GoldDivider />

          {onRestoreBackup && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-ink-muted bg-ivory border border-border-warm rounded-xl px-4 py-3">
              <span>Moving existing expenses from localhost? Restore your JSON backup to keep your old link &amp; data.</span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={restoring}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-gold/60 bg-white text-maroon-dark font-medium hover:bg-cream transition-colors shrink-0 disabled:opacity-60"
              >
                <Upload className="w-3.5 h-3.5" />
                {restoring ? 'Restoring...' : 'Restore Backup'}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={handleRestoreFile}
              />
            </div>
          )}

          <div className="flex items-start gap-2.5 text-xs text-ink-muted">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              No login or passwords required. Every new tracker generates a private 256-bit secret link — only family members with the link can access your records.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
