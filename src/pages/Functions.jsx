import { useState } from 'react';
import { Sparkles, Plus, ReceiptIndianRupee } from 'lucide-react';
import { ExpenseTable } from '../components/ExpenseTable';
import { EmptyState } from '../components/EmptyState';
import { formatCurrency } from '../utils/currency';

export function Functions({
  functionBreakdown = [],
  expenses = [],
  currency = 'INR',
  onAddFunction,
  onOpenAddExpenseForFunction,
  onEditExpense,
  onDeleteExpense,
  onRecordPayment,
  onMarkPaid,
}) {
  const [selectedFn, setSelectedFn] = useState('All');
  const [newFnName, setNewFnName] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    const trimmed = newFnName.trim();
    if (!trimmed) return;
    setAdding(true);
    try {
      await onAddFunction(trimmed);
      setNewFnName('');
      setSelectedFn(trimmed);
    } catch (err) {
      setError(err?.message || 'Could not add wedding function.');
    } finally {
      setAdding(false);
    }
  };

  const visibleExpenses =
    selectedFn === 'All'
      ? expenses
      : expenses.filter((e) => (e.function || 'Other') === selectedFn);

  const totalAll = functionBreakdown.reduce((s, r) => s + r.actualSpent, 0);

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-maroon-dark">
            Wedding Functions
          </h2>
          <p className="text-sm text-ink-muted">
            Track expenses ceremony by ceremony — from Haldi and Mehendi to Sangeet, Wedding, and Reception.
          </p>
        </div>

        <form onSubmit={handleCreate} className="flex gap-2 w-full lg:w-auto">
          <input
            type="text"
            className="input-warm lg:w-56"
            placeholder="New function (e.g., Engagement)"
            value={newFnName}
            onChange={(e) => setNewFnName(e.target.value)}
          />
          <button
            type="submit"
            disabled={adding || !newFnName.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-maroon text-cream text-sm font-medium hover:bg-maroon-dark transition-colors disabled:opacity-50 shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Function
          </button>
        </form>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Function Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setSelectedFn('All')}
          className={`text-left rounded-2xl p-5 border transition-all ${
            selectedFn === 'All'
              ? 'bg-maroon text-cream border-gold shadow-lg'
              : 'wedding-card'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-semibold uppercase tracking-wider ${
                selectedFn === 'All' ? 'text-gold-light' : 'text-ink-soft'
              }`}
            >
              All Celebrations
            </span>
            <Sparkles
              className={`w-4 h-4 ${
                selectedFn === 'All' ? 'text-gold' : 'text-gold-dark'
              }`}
            />
          </div>
          <p
            className={`font-display text-2xl font-bold mt-2 tabular-nums ${
              selectedFn === 'All' ? 'text-white' : 'text-maroon-dark'
            }`}
          >
            {formatCurrency(totalAll, currency)}
          </p>
          <p
            className={`text-xs mt-1 ${
              selectedFn === 'All' ? 'text-cream/80' : 'text-ink-muted'
            }`}
          >
            {expenses.length} total expense{expenses.length === 1 ? '' : 's'}
          </p>
        </button>

        {functionBreakdown.map((item) => {
          const isSelected = selectedFn === item.fn;
          const sharePct =
            totalAll > 0 ? Math.round((item.actualSpent / totalAll) * 100) : 0;
          return (
            <button
              key={item.fn}
              type="button"
              onClick={() => setSelectedFn(item.fn)}
              className={`text-left rounded-2xl p-5 border transition-all ${
                isSelected
                  ? 'bg-maroon text-cream border-gold shadow-lg'
                  : 'wedding-card'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`font-display text-lg font-semibold truncate ${
                    isSelected ? 'text-white' : 'text-maroon-dark'
                  }`}
                >
                  {item.fn}
                </span>
                <span
                  className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                    isSelected
                      ? 'bg-gold/25 text-gold-light'
                      : 'bg-cream text-ink-muted border border-border-warm'
                  }`}
                >
                  {sharePct}%
                </span>
              </div>

              <p
                className={`font-display text-2xl font-bold mt-2 tabular-nums ${
                  isSelected ? 'text-gold-light' : 'text-ink'
                }`}
              >
                {formatCurrency(item.actualSpent, currency)}
              </p>

              <div
                className={`flex items-center justify-between text-xs mt-2 pt-2 border-t ${
                  isSelected
                    ? 'border-gold/25 text-cream/80'
                    : 'border-border-warm/70 text-ink-muted'
                }`}
              >
                <span>
                  {item.expenseCount} expense{item.expenseCount === 1 ? '' : 's'}
                </span>
                <span>
                  Planned: {formatCurrency(item.plannedFuture, currency, { compact: true })}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Function Expenses */}
      <div className="wedding-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border-warm bg-cream/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-maroon-dark">
              {selectedFn === 'All'
                ? 'Expenses Across All Functions'
                : `${selectedFn} — Expense Breakdown`}
            </h3>
            <p className="text-xs text-ink-muted">
              Showing {visibleExpenses.length} transaction
              {visibleExpenses.length === 1 ? '' : 's'}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onOpenAddExpenseForFunction(
                selectedFn === 'All' ? '' : selectedFn
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-maroon text-cream text-xs font-medium hover:bg-maroon-dark transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add {selectedFn === 'All' ? 'Expense' : `${selectedFn} Expense`}
          </button>
        </div>

        {visibleExpenses.length === 0 ? (
          <div className="p-6">
            <EmptyState
              compact
              icon={ReceiptIndianRupee}
              title={`No expenses for ${selectedFn === 'All' ? 'any function' : selectedFn} yet`}
              description="Add an expense assigned to this celebration to see its breakdown here."
              actionLabel={`+ Add ${selectedFn === 'All' ? '' : `${selectedFn} `}Expense`}
              onAction={() =>
                onOpenAddExpenseForFunction(
                  selectedFn === 'All' ? '' : selectedFn
                )
              }
            />
          </div>
        ) : (
          <ExpenseTable
            expenses={visibleExpenses}
            currency={currency}
            onEdit={onEditExpense}
            onDelete={onDeleteExpense}
            onRecordPayment={onRecordPayment}
            onMarkPaid={onMarkPaid}
          />
        )}
      </div>
    </div>
  );
}
