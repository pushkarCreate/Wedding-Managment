import { Download, Printer, Award, TrendingUp, Wallet, CalendarClock } from 'lucide-react';
import {
  CategoryDonutChart,
  PlannedVsActualChart,
  FunctionSpendChart,
} from '../components/Charts';
import { WeddingMotif, GoldDivider } from '../components/Ornament';
import { formatCurrency } from '../utils/currency';
import { formatDate } from '../utils/date';
import {
  getExpensePaidAmount,
  getExpenseRemainingAmount,
  getHighestExpenseCategory,
} from '../utils/calculations';

export function Reports({
  weddingDetails,
  summary,
  categoryBreakdown = [],
  functionBreakdown = [],
  expenses = [],
  onExportCsv,
}) {
  const currency = weddingDetails?.currency || 'INR';
  const highestCategory = getHighestExpenseCategory(categoryBreakdown);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-fade-up print-container">
      {/* Screen Header */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-maroon-dark">
            Reports & Analytics
          </h2>
          <p className="text-sm text-ink-muted">
            Full financial overview with downloadable Excel CSV and printable PDF wedding summary.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gold/60 bg-cream text-maroon-dark text-sm font-medium hover:bg-gold-soft transition-colors"
          >
            <Download className="w-4 h-4 text-gold-dark" />
            Export CSV (Excel)
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-maroon text-cream text-sm font-medium hover:bg-maroon-dark transition-colors shadow-sm"
          >
            <Printer className="w-4 h-4" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Print-only Formal Wedding Report Header */}
      <div className="print-only text-center border-b-2 border-gold pb-4 mb-4">
        <div className="flex justify-center mb-2">
          <WeddingMotif className="w-8 h-8 text-maroon" />
        </div>
        <h1 className="font-display text-3xl font-bold text-maroon-dark">
          {weddingDetails?.weddingName || 'Our Family Wedding'}
        </h1>
        <p className="text-sm text-ink-muted mt-1">
          Wedding Expense Summary Report
          {weddingDetails?.weddingDate
            ? ` • ${formatDate(weddingDetails.weddingDate)}`
            : ''}
        </p>
        <p className="text-xs text-ink-soft mt-1">
          Generated on {formatDate(new Date().toISOString().slice(0, 10))}
        </p>
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="wedding-card p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs text-ink-soft font-semibold uppercase tracking-wider">
            <TrendingUp className="w-4 h-4 text-maroon" />
            Actual Spent
          </div>
          <p className="font-display text-xl sm:text-2xl font-bold text-maroon-dark mt-1.5 tabular-nums">
            {formatCurrency(summary.totalActualExpenses, currency)}
          </p>
          <p className="text-[11px] text-ink-muted mt-1">
            {summary.totalBudget > 0
              ? `${summary.utilizationPct}% of ${formatCurrency(
                  summary.totalBudget,
                  currency,
                  { compact: true }
                )} budget`
              : 'Overall budget not set'}
          </p>
        </div>

        <div className="wedding-card p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs text-ink-soft font-semibold uppercase tracking-wider">
            <CalendarClock className="w-4 h-4 text-gold-dark" />
            Planned Future
          </div>
          <p className="font-display text-xl sm:text-2xl font-bold text-ink mt-1.5 tabular-nums">
            {formatCurrency(summary.totalFutureExpenses, currency)}
          </p>
          <p className="text-[11px] text-ink-muted mt-1">
            Projected Total:{' '}
            {formatCurrency(summary.projectedSpending, currency, {
              compact: true,
            })}
          </p>
        </div>

        <div className="wedding-card p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs text-ink-soft font-semibold uppercase tracking-wider">
            <Wallet className="w-4 h-4 text-emerald-700" />
            Paid / Pending
          </div>
          <p className="font-display text-lg sm:text-xl font-bold text-emerald-700 mt-1.5 tabular-nums">
            {formatCurrency(summary.totalPaid, currency)}
          </p>
          <p className="text-[11px] text-rose-700 font-medium mt-1 tabular-nums">
            Pending: {formatCurrency(summary.totalPending, currency)}
          </p>
        </div>

        <div className="wedding-card p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs text-ink-soft font-semibold uppercase tracking-wider">
            <Award className="w-4 h-4 text-gold-dark" />
            Top Category
          </div>
          <p className="font-display text-lg font-bold text-maroon-dark mt-1.5 truncate">
            {highestCategory ? highestCategory.category : '—'}
          </p>
          <p className="text-[11px] text-ink-muted mt-1 tabular-nums">
            {highestCategory
              ? formatCurrency(highestCategory.actualSpent, currency)
              : 'No expenses yet'}
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="wedding-card p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-maroon-dark mb-1">
            Category-wise Distribution
          </h3>
          <p className="text-xs text-ink-muted mb-4">
            Share of actual wedding spending by category
          </p>
          <CategoryDonutChart
            categoryBreakdown={categoryBreakdown}
            currency={currency}
          />
        </div>

        <div className="wedding-card p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-maroon-dark mb-1">
            Function-wise Spending
          </h3>
          <p className="text-xs text-ink-muted mb-4">
            Actual vs planned spending for each ceremony
          </p>
          <FunctionSpendChart
            functionBreakdown={functionBreakdown}
            currency={currency}
          />
        </div>
      </div>

      <div className="wedding-card p-5 sm:p-6">
        <h3 className="font-display text-lg font-semibold text-maroon-dark mb-1">
          Planned vs Actual by Category
        </h3>
        <p className="text-xs text-ink-muted mb-4">
          Compare completed expenses against upcoming planned amounts
        </p>
        <PlannedVsActualChart
          categoryBreakdown={categoryBreakdown}
          currency={currency}
          height={290}
        />
      </div>

      {/* Category Breakdown Table */}
      <div className="wedding-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border-warm bg-cream/40">
          <h3 className="font-display text-lg font-semibold text-maroon-dark">
            Category-wise Financial Breakdown
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-border-warm bg-cream/70 text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold text-right">Budget</th>
                <th className="py-3 px-4 font-semibold text-right">Actual</th>
                <th className="py-3 px-4 font-semibold text-right">Planned</th>
                <th className="py-3 px-4 font-semibold text-right">Paid</th>
                <th className="py-3 px-4 font-semibold text-right">Pending</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-warm/65">
              {categoryBreakdown
                .filter(
                  (r) =>
                    r.allocatedBudget > 0 ||
                    r.actualSpent > 0 ||
                    r.plannedFuture > 0
                )
                .map((row) => (
                  <tr key={row.category}>
                    <td className="py-3 px-4 font-medium text-ink">
                      {row.category}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-ink-muted">
                      {row.allocatedBudget > 0
                        ? formatCurrency(row.allocatedBudget, currency)
                        : '—'}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-semibold text-maroon-dark">
                      {formatCurrency(row.actualSpent, currency)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-ink-muted">
                      {formatCurrency(row.plannedFuture, currency)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-emerald-700">
                      {formatCurrency(row.paid, currency)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-rose-700">
                      {formatCurrency(row.pending, currency)}
                    </td>
                  </tr>
                ))}
              {categoryBreakdown.every(
                (r) =>
                  r.allocatedBudget === 0 &&
                  r.actualSpent === 0 &&
                  r.plannedFuture === 0
              ) && (
                <tr>
                  <td
                    colSpan={6}
                    className="py-8 text-center text-sm text-ink-muted"
                  >
                    No spending or budget data recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Print-only Full Expense Itemization */}
      {expenses.length > 0 && (
        <div className="print-only pt-4">
          <GoldDivider className="mb-4" />
          <h3 className="font-display text-lg font-semibold text-maroon-dark mb-3">
            Detailed Expense List ({expenses.length} items)
          </h3>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-gold text-[10px] uppercase text-ink-muted">
                <th className="py-2 pr-2">Date</th>
                <th className="py-2 pr-2">Expense</th>
                <th className="py-2 pr-2">Category</th>
                <th className="py-2 pr-2">Function</th>
                <th className="py-2 text-right">Amount</th>
                <th className="py-2 text-right">Paid</th>
                <th className="py-2 text-right">Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-warm">
              {expenses.map((exp) => (
                <tr key={exp.id}>
                  <td className="py-1.5 pr-2 whitespace-nowrap">
                    {formatDate(exp.date)}
                  </td>
                  <td className="py-1.5 pr-2 font-medium">{exp.title}</td>
                  <td className="py-1.5 pr-2">{exp.category}</td>
                  <td className="py-1.5 pr-2">{exp.function}</td>
                  <td className="py-1.5 text-right tabular-nums">
                    {formatCurrency(exp.amount, currency)}
                  </td>
                  <td className="py-1.5 text-right tabular-nums">
                    {formatCurrency(getExpensePaidAmount(exp), currency)}
                  </td>
                  <td className="py-1.5 text-right tabular-nums">
                    {formatCurrency(getExpenseRemainingAmount(exp), currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
