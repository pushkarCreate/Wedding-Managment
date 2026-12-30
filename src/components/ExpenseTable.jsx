import { Edit3, Trash2, IndianRupee, CheckCircle2 } from 'lucide-react';
import { formatCurrency } from '../utils/currency';
import { formatDate } from '../utils/date';
import {
  getExpensePaidAmount,
  getExpenseRemainingAmount,
} from '../utils/calculations';
import { STATUS_BADGE_STYLES } from '../constants/defaults';

export function ExpenseTable({
  expenses = [],
  currency = 'INR',
  onEdit,
  onDelete,
  onRecordPayment,
  onMarkPaid,
  compact = false,
}) {
  return (
    <>
      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border-warm bg-cream/70 text-[11px] uppercase tracking-[0.06em] text-ink-muted">
              <th className="py-3 px-4 font-semibold">Expense</th>
              <th className="py-3 px-4 font-semibold">Category</th>
              {!compact && (
                <th className="py-3 px-4 font-semibold">Function</th>
              )}
              <th className="py-3 px-4 font-semibold">Date</th>
              <th className="py-3 px-4 font-semibold text-right">Amount</th>
              <th className="py-3 px-4 font-semibold">Status</th>
              <th className="py-3 px-4 font-semibold">Paid By</th>
              {(onEdit || onDelete || onRecordPayment || onMarkPaid) && (
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-border-warm/65 text-sm">
            {expenses.map((exp) => {
              const paid = getExpensePaidAmount(exp);
              const remaining = getExpenseRemainingAmount(exp);
              return (
                <tr
                  key={exp.id}
                  className="hover:bg-cream/40 transition-colors"
                >
                  <td className="py-3.5 px-4">
                    <p className="font-medium text-ink leading-snug">
                      {exp.title}
                    </p>
                    {exp.vendorName && (
                      <p className="text-xs text-ink-soft mt-0.5">
                        {exp.vendorName}
                      </p>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs bg-ivory border border-border-warm text-ink-muted whitespace-nowrap">
                      {exp.category}
                    </span>
                  </td>
                  {!compact && (
                    <td className="py-3.5 px-4 text-xs text-ink-muted whitespace-nowrap">
                      {exp.function || 'Other'}
                    </td>
                  )}
                  <td className="py-3.5 px-4 text-xs text-ink-muted whitespace-nowrap">
                    {formatDate(exp.date)}
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap tabular-nums">
                    <p className="font-semibold text-maroon-dark">
                      {formatCurrency(exp.amount, currency)}
                    </p>
                    {remaining > 0.01 && (
                      <p className="text-[11px] text-amber-800">
                        Paid {formatCurrency(paid, currency)} • Due{' '}
                        {formatCurrency(remaining, currency)}
                      </p>
                    )}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                        STATUS_BADGE_STYLES[exp.paymentStatus] ||
                        STATUS_BADGE_STYLES.Unpaid
                      }`}
                    >
                      {exp.paymentStatus}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-ink-muted">
                    {exp.paidBy || '—'}
                  </td>
                  {(onEdit || onDelete || onRecordPayment || onMarkPaid) && (
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {remaining > 0.01 && onRecordPayment && (
                          <button
                            type="button"
                            onClick={() => onRecordPayment(exp)}
                            className="p-1.5 rounded-lg text-gold-dark hover:bg-gold-soft transition-colors"
                            title="Record installment payment"
                            aria-label={`Record payment for ${exp.title}`}
                          >
                            <IndianRupee className="w-4 h-4" />
                          </button>
                        )}
                        {remaining > 0.01 && onMarkPaid && (
                          <button
                            type="button"
                            onClick={() => onMarkPaid(exp)}
                            className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 transition-colors"
                            title="Mark as Paid"
                            aria-label={`Mark ${exp.title} as paid`}
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        )}
                        {onEdit && (
                          <button
                            type="button"
                            onClick={() => onEdit(exp)}
                            className="p-1.5 rounded-lg text-maroon hover:bg-maroon/10 transition-colors"
                            title="Edit expense"
                            aria-label={`Edit ${exp.title}`}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        )}
                        {onDelete && (
                          <button
                            type="button"
                            onClick={() => onDelete(exp)}
                            className="p-1.5 rounded-lg text-rose-700 hover:bg-rose-50 transition-colors"
                            title="Delete expense"
                            aria-label={`Delete ${exp.title}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden divide-y divide-border-warm">
        {expenses.map((exp) => {
          const paid = getExpensePaidAmount(exp);
          const remaining = getExpenseRemainingAmount(exp);
          return (
            <div key={exp.id} className="p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-ink text-sm leading-snug">
                    {exp.title}
                  </p>
                  <p className="text-xs text-ink-muted mt-0.5">
                    {exp.category}
                    {exp.function ? ` • ${exp.function}` : ''}
                  </p>
                </div>
                <p className="font-display font-bold text-maroon-dark text-base tabular-nums shrink-0">
                  {formatCurrency(exp.amount, currency)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                    STATUS_BADGE_STYLES[exp.paymentStatus] ||
                    STATUS_BADGE_STYLES.Unpaid
                  }`}
                >
                  {exp.paymentStatus}
                </span>
                <span className="text-ink-soft">{formatDate(exp.date)}</span>
                {exp.paidBy && (
                  <span className="text-ink-soft">• Paid by {exp.paidBy}</span>
                )}
              </div>

              {remaining > 0.01 && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200/70 rounded-lg px-2.5 py-1">
                  Paid: {formatCurrency(paid, currency)} &nbsp;|&nbsp; Remaining:{' '}
                  {formatCurrency(remaining, currency)}
                </p>
              )}

              {(onEdit || onDelete || onRecordPayment || onMarkPaid) && (
                <div className="flex items-center gap-2 pt-1">
                  {remaining > 0.01 && onRecordPayment && (
                    <button
                      type="button"
                      onClick={() => onRecordPayment(exp)}
                      className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-gold-soft text-maroon-dark"
                    >
                      Add Payment
                    </button>
                  )}
                  {remaining > 0.01 && onMarkPaid && (
                    <button
                      type="button"
                      onClick={() => onMarkPaid(exp)}
                      className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800"
                    >
                      Mark Paid
                    </button>
                  )}
                  <div className="ml-auto flex items-center gap-1">
                    {onEdit && (
                      <button
                        type="button"
                        onClick={() => onEdit(exp)}
                        className="p-1.5 rounded-lg text-maroon bg-maroon/5"
                        aria-label={`Edit ${exp.title}`}
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    )}
                    {onDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(exp)}
                        className="p-1.5 rounded-lg text-rose-700 bg-rose-50"
                        aria-label={`Delete ${exp.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
