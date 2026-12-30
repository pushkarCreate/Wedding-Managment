import { useMemo, useState } from 'react';
import {
  WalletCards,
  CheckCircle2,
  Clock,
  IndianRupee,
  ChevronDown,
  ChevronUp,
  Trash2,
} from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { formatCurrency } from '../utils/currency';
import { formatDate } from '../utils/date';
import {
  getExpensePaidAmount,
  getExpenseRemainingAmount,
} from '../utils/calculations';
import { STATUS_BADGE_STYLES } from '../constants/defaults';

export function Payments({
  expenses = [],
  payments = [],
  summary,
  currency = 'INR',
  onRecordPayment,
  onMarkPaid,
  onDeleteInstallment,
  onOpenAddExpense,
}) {
  const [filter, setFilter] = useState('Pending');
  const [expandedId, setExpandedId] = useState(null);

  const paymentsByExpense = useMemo(() => {
    const map = new Map();
    for (const p of payments) {
      if (!map.has(p.expenseId)) map.set(p.expenseId, []);
      map.get(p.expenseId).push(p);
    }
    return map;
  }, [payments]);

  const filteredExpenses = useMemo(() => {
    if (filter === 'Pending') {
      return expenses.filter((e) => getExpenseRemainingAmount(e) > 0.005);
    }
    if (filter === 'Paid') {
      return expenses.filter((e) => getExpenseRemainingAmount(e) <= 0.005);
    }
    return expenses;
  }, [expenses, filter]);

  const pendingCount = expenses.filter(
    (e) => getExpenseRemainingAmount(e) > 0.005
  ).length;
  const paidCount = expenses.length - pendingCount;

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h2 className="font-display text-2xl font-bold text-maroon-dark">
          Vendor Payment Tracking
        </h2>
        <p className="text-sm text-ink-muted">
          Track advances and record installment payments against existing bookings — additional payments update the original expense without double-counting.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="wedding-card p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-ink-soft font-semibold">
              Total Booked Value
            </p>
            <p className="font-display text-2xl font-bold text-maroon-dark mt-1 tabular-nums">
              {formatCurrency(summary.totalActualExpenses, currency)}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-maroon/10 text-maroon flex items-center justify-center">
            <WalletCards className="w-5 h-5" />
          </div>
        </div>

        <div className="wedding-card p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-ink-soft font-semibold">
              Total Amount Paid
            </p>
            <p className="font-display text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
              {formatCurrency(summary.totalPaid, currency)}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="wedding-card p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-ink-soft font-semibold">
              Remaining Pending
            </p>
            <p className="font-display text-2xl font-bold text-rose-700 mt-1 tabular-nums">
              {formatCurrency(summary.totalPending, currency)}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="inline-flex p-1 rounded-xl bg-cream border border-border-warm">
        {[
          { id: 'Pending', label: `Pending (${pendingCount})` },
          { id: 'Paid', label: `Fully Paid (${paidCount})` },
          { id: 'All', label: `All (${expenses.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
              filter === tab.id
                ? 'bg-maroon text-cream shadow-sm'
                : 'text-ink-muted hover:text-maroon'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Payment Cards */}
      {filteredExpenses.length === 0 ? (
        <EmptyState
          icon={filter === 'Pending' ? CheckCircle2 : WalletCards}
          title={
            expenses.length === 0
              ? 'No expenses or vendor bookings yet'
              : filter === 'Pending'
              ? 'All vendor payments are settled!'
              : 'No items in this view'
          }
          description={
            expenses.length === 0
              ? 'Add an expense (with Paid, Partially Paid, or Unpaid status) to track installment payments here.'
              : 'You have zero remaining dues in this category.'
          }
          actionLabel={expenses.length === 0 ? '+ Add Expense' : undefined}
          onAction={expenses.length === 0 ? onOpenAddExpense : undefined}
        />
      ) : (
        <div className="space-y-3.5">
          {filteredExpenses.map((exp) => {
            const total = Number(exp.amount) || 0;
            const paid = getExpensePaidAmount(exp);
            const remaining = getExpenseRemainingAmount(exp);
            const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
            const history = paymentsByExpense.get(exp.id) || [];
            const isExpanded = expandedId === exp.id;

            return (
              <div key={exp.id} className="wedding-card overflow-hidden">
                <div className="p-5 space-y-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg font-semibold text-maroon-dark">
                          {exp.title}
                        </h3>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                            STATUS_BADGE_STYLES[exp.paymentStatus] ||
                            STATUS_BADGE_STYLES.Unpaid
                          }`}
                        >
                          {exp.paymentStatus}
                        </span>
                      </div>
                      <p className="text-xs text-ink-muted mt-0.5">
                        {exp.vendorName ? `Vendor: ${exp.vendorName} • ` : ''}
                        {exp.category} • {exp.function || 'Other'}
                        {exp.nextPaymentDate && remaining > 0.01 && (
                          <span className="text-rose-700 font-medium">
                            {' '}
                            • Next due: {formatDate(exp.nextPaymentDate)}
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {remaining > 0.01 && (
                        <>
                          <button
                            type="button"
                            onClick={() => onRecordPayment(exp)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-maroon text-cream text-xs font-medium hover:bg-maroon-dark transition-colors shadow-sm"
                          >
                            <IndianRupee className="w-3.5 h-3.5" />
                            Add Payment
                          </button>
                          <button
                            type="button"
                            onClick={() => onMarkPaid(exp)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium hover:bg-emerald-100 transition-colors"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Mark as Paid
                          </button>
                        </>
                      )}
                      {history.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedId(isExpanded ? null : exp.id)
                          }
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-border-warm bg-cream/60 text-xs font-medium text-ink-muted hover:text-maroon transition-colors"
                        >
                          History ({history.length})
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Numbers Grid & Progress */}
                  <div className="grid grid-cols-3 gap-3 text-center sm:text-left">
                    <div className="rounded-xl bg-ivory border border-border-warm px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wider text-ink-soft font-semibold">
                        Total Amount
                      </p>
                      <p className="font-semibold text-sm sm:text-base text-ink tabular-nums mt-0.5">
                        {formatCurrency(total, currency)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wider text-emerald-700 font-semibold">
                        Amount Paid ({pct}%)
                      </p>
                      <p className="font-semibold text-sm sm:text-base text-emerald-800 tabular-nums mt-0.5">
                        {formatCurrency(paid, currency)}
                      </p>
                    </div>
                    <div
                      className={`rounded-xl border px-3 py-2 ${
                        remaining > 0.01
                          ? 'bg-rose-50/70 border-rose-200/80'
                          : 'bg-cream border-border-warm'
                      }`}
                    >
                      <p
                        className={`text-[10px] uppercase tracking-wider font-semibold ${
                          remaining > 0.01
                            ? 'text-rose-700'
                            : 'text-ink-soft'
                        }`}
                      >
                        Remaining Balance
                      </p>
                      <p
                        className={`font-semibold text-sm sm:text-base tabular-nums mt-0.5 ${
                          remaining > 0.01 ? 'text-rose-800' : 'text-ink-muted'
                        }`}
                      >
                        {formatCurrency(remaining, currency)}
                      </p>
                    </div>
                  </div>

                  <div className="h-2 w-full rounded-full bg-gold-soft overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        remaining <= 0.01
                          ? 'bg-emerald-600'
                          : 'bg-gradient-to-r from-maroon to-gold'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Expandable Installment History */}
                {isExpanded && history.length > 0 && (
                  <div className="border-t border-border-warm bg-cream/55 px-5 py-3.5 space-y-2">
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-maroon-dark">
                      Installment History
                    </p>
                    <ul className="divide-y divide-border-warm/60">
                      {history.map((pay) => (
                        <li
                          key={pay.id}
                          className="py-2 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-ink">
                              {formatDate(pay.paymentDate)} •{' '}
                              {pay.paymentMethod || 'UPI'}
                            </p>
                            {pay.notes && (
                              <p className="text-ink-soft truncate">
                                {pay.notes}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-semibold text-emerald-700 tabular-nums">
                              {formatCurrency(pay.amount, currency)}
                            </span>
                            <button
                              type="button"
                              onClick={() => onDeleteInstallment(pay)}
                              className="p-1 rounded-md text-rose-700 hover:bg-rose-100 transition-colors"
                              title="Remove installment record"
                              aria-label="Remove installment record"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
