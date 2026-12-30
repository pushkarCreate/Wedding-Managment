import { useState, useEffect } from 'react';
import { PiggyBank, AlertTriangle, CheckCircle2, Save } from 'lucide-react';
import { formatCurrency, parseAmount, getCurrencyMeta } from '../utils/currency';

export function Budget({
  weddingDetails,
  summary,
  categoryBreakdown = [],
  onSaveBudgetSettings,
}) {
  const currency = weddingDetails?.currency || 'INR';
  const currencySymbol = getCurrencyMeta(currency).symbol;

  const [overallBudget, setOverallBudget] = useState('');
  const [drafts, setDrafts] = useState({});
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setOverallBudget(
      weddingDetails?.totalBudget ? String(weddingDetails.totalBudget) : ''
    );
    const map = {};
    categoryBreakdown.forEach((row) => {
      map[row.category] = row.allocatedBudget > 0 ? String(row.allocatedBudget) : '';
    });
    setDrafts(map);
    setDirty(false);
  }, [weddingDetails?.totalBudget, weddingDetails?.categoryBudgets, categoryBreakdown.length]);

  const totalAllocated = Object.values(drafts).reduce(
    (s, val) => s + Math.max(0, parseAmount(val)),
    0
  );
  const overallDraftNum = Math.max(0, parseAmount(overallBudget));

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      const categoryBudgets = {};
      for (const [cat, val] of Object.entries(drafts)) {
        const num = Math.max(0, parseAmount(val));
        if (num > 0) categoryBudgets[cat] = num;
      }
      await onSaveBudgetSettings({
        totalBudget: overallDraftNum,
        categoryBudgets,
      });
      setDirty(false);
    } finally {
      setSaving(false);
    }
  };

  const renderBadge = (level, pct) => {
    if (level === 'exceeded') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-rose-50 text-rose-800 border border-rose-200">
          <AlertTriangle className="w-3 h-3" /> Exceeded ({pct}%)
        </span>
      );
    }
    if (level === 'critical') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-red-50 text-red-800 border border-red-200">
          <AlertTriangle className="w-3 h-3" /> 90%+ ({pct}%)
        </span>
      );
    }
    if (level === 'warning') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200">
          <AlertTriangle className="w-3 h-3" /> 75%+ ({pct}%)
        </span>
      );
    }
    if (level === 'healthy') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3" /> On track ({pct}%)
        </span>
      );
    }
    return <span className="text-xs text-ink-soft">—</span>;
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-maroon-dark">
            Budget Management
          </h2>
          <p className="text-sm text-ink-muted">
            Set your overall wedding budget and allocate limits to each category with automatic alerts at 75%, 90%, and 100%+.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSaveAll}
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-maroon text-cream text-sm font-medium hover:bg-maroon-dark transition-colors shadow-sm disabled:opacity-60 shrink-0"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : dirty ? 'Save Budget Changes' : 'Save Budgets'}
        </button>
      </div>

      {/* Overall Budget Warning */}
      {summary.totalBudget > 0 && summary.alertLevel === 'exceeded' && (
        <div className="rounded-2xl bg-rose-50 border border-rose-300 px-4 py-3.5 flex items-center gap-3 text-rose-900 text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>
            <strong>Overall wedding budget exceeded</strong> by{' '}
            {formatCurrency(Math.abs(summary.remainingBudget), currency)}.
          </span>
        </div>
      )}

      {/* Overall Budget Control Card */}
      <div className="wedding-card p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-4 gap-5 items-center">
        <div className="lg:col-span-2 space-y-2">
          <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-maroon-dark">
            <PiggyBank className="w-4 h-4 text-gold-dark" />
            Overall Wedding Budget ({currencySymbol})
          </label>
          <input
            type="number"
            min="0"
            step="any"
            className="input-warm text-lg font-display font-bold text-maroon-dark tabular-nums"
            value={overallBudget}
            onChange={(e) => {
              setOverallBudget(e.target.value);
              setDirty(true);
            }}
            placeholder="e.g., 2500000"
          />
          {totalAllocated > overallDraftNum && overallDraftNum > 0 && (
            <p className="text-xs text-amber-800">
              Note: Sum of category budgets (
              {formatCurrency(totalAllocated, currency)}) exceeds overall budget by{' '}
              {formatCurrency(totalAllocated - overallDraftNum, currency)}.
            </p>
          )}
        </div>

        <div className="rounded-xl bg-cream/70 border border-border-warm p-3.5">
          <p className="text-[11px] uppercase tracking-wider text-ink-soft font-semibold">
            Category Allocated
          </p>
          <p className="font-display text-xl font-bold text-ink mt-0.5 tabular-nums">
            {formatCurrency(totalAllocated, currency)}
          </p>
        </div>

        <div className="rounded-xl bg-cream/70 border border-border-warm p-3.5">
          <p className="text-[11px] uppercase tracking-wider text-ink-soft font-semibold">
            Actual Spent So Far
          </p>
          <p className="font-display text-xl font-bold text-maroon-dark mt-0.5 tabular-nums">
            {formatCurrency(summary.totalActualExpenses, currency)}
          </p>
        </div>
      </div>

      {/* Category Budgets Table */}
      <div className="wedding-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border-warm bg-cream/40">
          <h3 className="font-display text-lg font-semibold text-maroon-dark">
            Category-wise Budget Allocation
          </h3>
          <p className="text-xs text-ink-muted">
            Enter amounts below and click “Save Budgets” to update across all family devices.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border-warm bg-cream/70 text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold w-44">
                  Allocated Budget ({currencySymbol})
                </th>
                <th className="py-3 px-4 font-semibold text-right">
                  Actual Spent
                </th>
                <th className="py-3 px-4 font-semibold text-right">Remaining</th>
                <th className="py-3 px-4 font-semibold min-w-[200px]">
                  Utilization
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-warm/65 text-sm">
              {categoryBreakdown.map((row) => {
                const draftVal = drafts[row.category] ?? '';
                const allocated = Math.max(0, parseAmount(draftVal));
                const remaining = allocated - row.actualSpent;
                const utilPct =
                  allocated > 0
                    ? Math.round((row.actualSpent / allocated) * 1000) / 10
                    : 0;
                const level =
                  allocated > 0
                    ? utilPct > 100
                      ? 'exceeded'
                      : utilPct >= 90
                      ? 'critical'
                      : utilPct >= 75
                      ? 'warning'
                      : 'healthy'
                    : 'none';
                const barClass =
                  level === 'exceeded'
                    ? 'bg-rose-600'
                    : level === 'critical'
                    ? 'bg-red-500'
                    : level === 'warning'
                    ? 'bg-amber-500'
                    : 'bg-emerald-600';

                return (
                  <tr
                    key={row.category}
                    className="hover:bg-cream/35 transition-colors"
                  >
                    <td className="py-3 px-4 font-medium text-ink whitespace-nowrap">
                      {row.category}
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        className="input-warm py-1.5 text-sm tabular-nums"
                        value={draftVal}
                        onChange={(e) => {
                          setDrafts((prev) => ({
                            ...prev,
                            [row.category]: e.target.value,
                          }));
                          setDirty(true);
                        }}
                        placeholder="0"
                        aria-label={`Budget for ${row.category}`}
                      />
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-maroon-dark tabular-nums whitespace-nowrap">
                      {formatCurrency(row.actualSpent, currency)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-medium tabular-nums whitespace-nowrap ${
                        allocated > 0 && remaining < 0
                          ? 'text-rose-700'
                          : 'text-ink-muted'
                      }`}
                    >
                      {allocated > 0
                        ? formatCurrency(remaining, currency)
                        : '—'}
                    </td>
                    <td className="py-3 px-4">
                      {allocated > 0 ? (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            {renderBadge(level, utilPct)}
                          </div>
                          <div className="h-2 w-full rounded-full bg-gold-soft overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${barClass}`}
                              style={{
                                width: `${Math.min(100, Math.max(0, utilPct))}%`,
                              }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-ink-soft">
                          Not budgeted
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
