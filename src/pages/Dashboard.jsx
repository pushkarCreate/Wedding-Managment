import {
  PiggyBank,
  ReceiptIndianRupee,
  CalendarClock,
  Wallet,
  Edit3,
  AlertTriangle,
  ArrowRight,
  Calendar,
  TrendingUp,
  Plus,
  Equal,
  Calculator,
} from 'lucide-react';
import { SummaryCard } from '../components/SummaryCard';
import { CategoryDonutChart, PlannedVsActualChart } from '../components/Charts';
import { ExpenseTable } from '../components/ExpenseTable';
import { EmptyState } from '../components/EmptyState';
import { WeddingMotif } from '../components/Ornament';
import { formatCurrency } from '../utils/currency';
import { formatDate, getCountdownLabel } from '../utils/date';
import { PRIORITY_BADGE_STYLES } from '../constants/defaults';

export function Dashboard({
  weddingDetails,
  summary,
  categoryBreakdown,
  expenses,
  upcomingPayments,
  onNavigate,
  onOpenEditWedding,
  onOpenAddExpense,
  onOpenAddFuture,
  onEditExpense,
  onDeleteExpense,
  onRecordPayment,
  onMarkPaid,
}) {
  const currency = weddingDetails?.currency || 'INR';
  const countdown = getCountdownLabel(weddingDetails?.weddingDate);
  const recentExpenses = expenses.slice(0, 5);
  const topUpcoming = upcomingPayments.slice(0, 5);

  const clampedBarWidth = Math.min(100, Math.max(0, summary.utilizationPct));
  const projectedBarWidth = Math.min(
    100,
    Math.max(0, summary.projectedUtilizationPct)
  );

  const barColor =
    summary.alertLevel === 'exceeded'
      ? 'bg-rose-600'
      : summary.alertLevel === 'critical'
      ? 'bg-red-500'
      : summary.alertLevel === 'warning'
      ? 'bg-amber-500'
      : 'bg-gradient-to-r from-maroon via-royal to-gold';

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Traditional Wedding Invitation Hero Banner */}
      <section className="royal-hero rounded-2xl p-6 sm:p-8 text-cream shadow-lg border border-gold/40">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="hidden sm:flex w-14 h-14 rounded-2xl bg-gold/15 border border-gold/50 items-center justify-center shrink-0">
              <WeddingMotif className="w-8 h-8 text-gold" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-gold-light font-medium">
                Wedding Celebration Ledger
              </p>
              <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-white mt-1 leading-tight">
                {weddingDetails?.weddingName || 'Our Family Wedding'}
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-2.5 text-sm text-cream/90">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-gold" />
                  {weddingDetails?.weddingDate
                    ? formatDate(weddingDetails.weddingDate)
                    : 'Wedding date not set yet'}
                </span>
                {countdown && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gold/20 text-gold-light border border-gold/40">
                    {countdown}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenEditWedding}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 text-white border border-gold/50 text-sm font-medium transition-colors"
            >
              <Edit3 className="w-4 h-4 text-gold-light" />
              Edit Wedding Details
            </button>
            <button
              type="button"
              onClick={onOpenAddExpense}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gold hover:bg-gold-light text-maroon-dark text-sm font-semibold transition-colors shadow-md"
            >
              <Plus className="w-4 h-4" />
              Add Expense
            </button>
          </div>
        </div>
      </section>

      {/* Budget Warning Banner */}
      {summary.totalBudget > 0 &&
        (summary.alertLevel === 'exceeded' ||
          summary.alertLevel === 'critical' ||
          summary.alertLevel === 'warning' ||
          summary.projectedAlertLevel === 'exceeded') && (
          <div
            className={`rounded-2xl border px-4 py-3.5 flex items-start gap-3 ${
              summary.alertLevel === 'exceeded'
                ? 'bg-rose-50 border-rose-300 text-rose-900'
                : summary.alertLevel === 'critical'
                ? 'bg-red-50 border-red-200 text-red-900'
                : 'bg-amber-50 border-amber-300 text-amber-900'
            }`}
          >
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="text-sm leading-snug flex-1">
              {summary.alertLevel === 'exceeded' ? (
                <p>
                  <span className="font-semibold">Budget Exceeded:</span> Actual
                  expenses have surpassed your overall wedding budget by{' '}
                  <span className="font-semibold">
                    {formatCurrency(Math.abs(summary.remainingBudget), currency)}
                  </span>
                  .
                </p>
              ) : summary.alertLevel === 'critical' ? (
                <p>
                  <span className="font-semibold">Heads Up (90%+ Used):</span>{' '}
                  You have spent {summary.utilizationPct}% of your overall
                  wedding budget.
                </p>
              ) : summary.alertLevel === 'warning' ? (
                <p>
                  <span className="font-semibold">Approaching Budget (75%+):</span>{' '}
                  You have utilized {summary.utilizationPct}% of your wedding
                  budget.
                </p>
              ) : (
                <p>
                  <span className="font-semibold">Final Total Alert:</span>{' '}
                  Already spent + future expenses (
                  {formatCurrency(summary.projectedSpending, currency)}) exceed
                  your total budget by{' '}
                  <span className="font-semibold">
                    {formatCurrency(Math.abs(summary.projectedRemaining), currency)}
                  </span>
                  .
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('budget')}
              className="text-xs font-semibold underline underline-offset-2 shrink-0 self-center"
            >
              Review Budget
            </button>
          </div>
        )}

      {/* Clear Step-by-Step Summary: Done + Future = Final Amount, then Remaining & Total Budget */}
      <section className="space-y-4">
        {/* Equation Card: Already Spent + Future Expenses = Final Total Amount */}
        <div className="wedding-card p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-maroon/10 text-maroon flex items-center justify-center shrink-0">
                <Calculator className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-display text-base sm:text-lg font-semibold text-maroon-dark leading-tight">
                  Expense Total Breakdown
                </h3>
                <p className="text-[11px] sm:text-xs text-ink-muted">
                  Already spent plus planned future expenses equals your final wedding amount
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-stretch gap-2.5 lg:gap-2">
            {/* Step 1: Already Spent (Done) */}
            <div className="flex-1 rounded-xl border border-maroon/20 bg-cream/55 p-4 flex flex-col justify-between gap-2">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.07em] text-maroon">
                  Already Spent (Done)
                </span>
                <ReceiptIndianRupee className="w-4 h-4 text-maroon shrink-0" />
              </div>
              <p className="font-display text-2xl sm:text-[1.7rem] font-bold text-maroon-dark tabular-nums leading-tight">
                {formatCurrency(summary.totalActualExpenses, currency)}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-ink-muted pt-1.5 border-t border-border-warm/70">
                <span>
                  {summary.expenseCount} done expense
                  {summary.expenseCount === 1 ? '' : 's'}
                </span>
                {summary.totalPending > 0 ? (
                  <span className="font-medium text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-full">
                    {formatCurrency(summary.totalPending, currency, {
                      compact: true,
                    })}{' '}
                    pending
                  </span>
                ) : summary.expenseCount > 0 ? (
                  <span className="font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full">
                    All paid
                  </span>
                ) : null}
              </div>
            </div>

            {/* + Symbol */}
            <div className="flex items-center justify-center shrink-0 py-0.5 lg:py-0">
              <span
                className="w-8 h-8 rounded-full bg-gold-soft border border-gold/60 text-maroon-dark flex items-center justify-center shadow-xs"
                aria-hidden="true"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
              </span>
            </div>

            {/* Step 2: Future Expenses */}
            <div className="flex-1 rounded-xl border border-royal/20 bg-cream/55 p-4 flex flex-col justify-between gap-2">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.07em] text-royal">
                  Future Expenses (Planned)
                </span>
                <CalendarClock className="w-4 h-4 text-royal shrink-0" />
              </div>
              <p className="font-display text-2xl sm:text-[1.7rem] font-bold text-ink tabular-nums leading-tight">
                {formatCurrency(summary.totalFutureExpenses, currency)}
              </p>
              <p className="text-[11px] text-ink-muted pt-1.5 border-t border-border-warm/70">
                {summary.activeFutureCount} upcoming item
                {summary.activeFutureCount === 1 ? '' : 's'} not yet spent
              </p>
            </div>

            {/* = Symbol */}
            <div className="flex items-center justify-center shrink-0 py-0.5 lg:py-0">
              <span
                className="w-8 h-8 rounded-full bg-maroon text-gold-light border border-gold/60 flex items-center justify-center shadow-xs"
                aria-hidden="true"
              >
                <Equal className="w-4 h-4 stroke-[2.5]" />
              </span>
            </div>

            {/* Step 3: Final Total Amount (Done + Future) */}
            <div className="flex-1 rounded-xl border-2 border-gold bg-gradient-to-br from-maroon-dark via-maroon to-royal text-cream p-4 flex flex-col justify-between gap-2 shadow-md">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.07em] text-gold-light">
                  Final Total Amount
                </span>
                <TrendingUp className="w-4 h-4 text-gold shrink-0" />
              </div>
              <p className="font-display text-2xl sm:text-[1.75rem] font-bold text-white tabular-nums leading-tight">
                {formatCurrency(summary.projectedSpending, currency)}
              </p>
              <div className="flex items-center justify-between gap-2 text-[11px] text-cream/85 pt-1.5 border-t border-gold/30">
                <span>Already Spent + Future</span>
                {summary.totalBudget > 0 && (
                  <span
                    className={`font-semibold px-2 py-0.5 rounded-full ${
                      summary.projectedAlertLevel === 'exceeded'
                        ? 'bg-rose-500/90 text-white'
                        : summary.projectedAlertLevel === 'critical'
                        ? 'bg-red-500/85 text-white'
                        : summary.projectedAlertLevel === 'warning'
                        ? 'bg-amber-400 text-maroon-dark'
                        : 'bg-gold/25 text-gold-light'
                    }`}
                  >
                    {summary.projectedUtilizationPct}% of budget
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Budget Comparison Row: Remaining Budget & Total Wedding Budget */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SummaryCard
            title="Remaining Budget (After Final Total)"
            value={formatCurrency(summary.projectedRemaining, currency)}
            subtitle={
              summary.totalBudget > 0
                ? summary.projectedRemaining >= 0
                  ? `Total Budget − Final Amount • Left before future: ${formatCurrency(
                      summary.remainingBudget,
                      currency
                    )}`
                  : `Over budget after planned costs • Left before future: ${formatCurrency(
                      summary.remainingBudget,
                      currency
                    )}`
                : 'Set a total budget to see remaining amount'
            }
            badge={
              summary.totalBudget > 0
                ? summary.projectedRemaining >= 0
                  ? 'Within budget'
                  : 'Over budget'
                : undefined
            }
            badgeTone={
              summary.projectedRemaining < 0
                ? 'danger'
                : summary.projectedAlertLevel === 'warning' ||
                  summary.projectedAlertLevel === 'critical'
                ? 'warn'
                : 'good'
            }
            icon={Wallet}
            accent={summary.projectedRemaining < 0 ? 'danger' : 'emerald'}
          />

          <SummaryCard
            title="Total Wedding Budget"
            value={formatCurrency(summary.totalBudget, currency)}
            subtitle={
              summary.totalBudget > 0
                ? `Done so far: ${summary.utilizationPct}% • Done + Future: ${summary.projectedUtilizationPct}%`
                : 'Click "Edit Wedding Details" to set your budget'
            }
            badge={
              summary.totalBudget > 0
                ? `${summary.projectedUtilizationPct}% total used`
                : undefined
            }
            badgeTone={
              summary.projectedAlertLevel === 'exceeded' ||
              summary.projectedAlertLevel === 'critical'
                ? 'danger'
                : summary.projectedAlertLevel === 'warning'
                ? 'warn'
                : 'neutral'
            }
            icon={PiggyBank}
            accent="gold"
          />
        </div>
      </section>

      {/* Budget Utilization Progress Bar */}
      <section className="wedding-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-semibold text-maroon-dark flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-gold-dark" />
              Budget Utilization
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Dark bar shows already spent; gold bar adds future planned expenses up to the final total.
            </p>
          </div>
          {summary.totalBudget > 0 && (
            <div className="text-left sm:text-right">
              <p className="text-[11px] uppercase tracking-wider text-ink-soft font-semibold">
                Final Total vs Budget
              </p>
              <p className="font-display text-lg font-bold text-maroon-dark tabular-nums">
                {formatCurrency(summary.projectedSpending, currency)}{' '}
                <span className="text-sm font-sans font-normal text-ink-muted">
                  / {formatCurrency(summary.totalBudget, currency)}
                </span>
              </p>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <div className="relative h-4 w-full rounded-full bg-gold-soft/80 border border-border-warm overflow-hidden">
            {/* Final total (Done + Future) bar */}
            {summary.totalBudget > 0 && projectedBarWidth > clampedBarWidth && (
              <div
                className="absolute inset-y-0 left-0 bg-gold/55 transition-all duration-500"
                style={{ width: `${projectedBarWidth}%` }}
                title={`Final Total (Done + Future): ${summary.projectedUtilizationPct}%`}
              />
            )}
            {/* Already spent (Done) bar */}
            <div
              className={`relative h-full rounded-full transition-all duration-500 ${barColor}`}
              style={{ width: `${clampedBarWidth}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-maroon" />
                Already Spent: <strong className="text-ink">{formatCurrency(summary.totalActualExpenses, currency)}</strong>
                {summary.totalBudget > 0 && ` (${summary.utilizationPct}%)`}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-gold" />
                Future Planned: <strong className="text-ink">{formatCurrency(summary.totalFutureExpenses, currency)}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-maroon-dark ring-1 ring-gold" />
                Final Total: <strong className="text-maroon-dark">{formatCurrency(summary.projectedSpending, currency)}</strong>
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5">
              Paid: <strong className="text-emerald-700">{formatCurrency(summary.totalPaid, currency)}</strong>
              <span className="text-border-warm">|</span>
              Pending Due: <strong className="text-rose-700">{formatCurrency(summary.totalPending, currency)}</strong>
            </span>
          </div>
        </div>
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="wedding-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-maroon-dark">
                Category-wise Expenses
              </h3>
              <p className="text-xs text-ink-muted">
                Where the wedding budget is actually being spent
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-medium text-maroon hover:underline inline-flex items-center gap-1 shrink-0"
            >
              Reports <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <CategoryDonutChart
            categoryBreakdown={categoryBreakdown}
            currency={currency}
          />
        </div>

        <div className="wedding-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-maroon-dark">
                Planned vs Actual
              </h3>
              <p className="text-xs text-ink-muted">
                Compare actual spending against active planned future costs
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('future')}
              className="text-xs font-medium text-maroon hover:underline inline-flex items-center gap-1 shrink-0"
            >
              Planned <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <PlannedVsActualChart
            categoryBreakdown={categoryBreakdown}
            currency={currency}
          />
        </div>
      </section>

      {/* Recent Expenses & Upcoming Payments */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 wedding-card overflow-hidden">
          <div className="px-5 py-4 border-b border-border-warm flex items-center justify-between gap-2 bg-cream/40">
            <div>
              <h3 className="font-display text-lg font-semibold text-maroon-dark">
                Recent Expenses
              </h3>
              <p className="text-xs text-ink-muted">
                Latest transactions across the family
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('expenses')}
              className="text-xs font-medium text-maroon hover:underline inline-flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {recentExpenses.length === 0 ? (
            <div className="p-5">
              <EmptyState
                compact
                icon={ReceiptIndianRupee}
                title="No wedding expenses yet"
                description="Start by recording your first booking, shopping bill, or ceremony expense."
                actionLabel="+ Add First Expense"
                onAction={onOpenAddExpense}
              />
            </div>
          ) : (
            <ExpenseTable
              expenses={recentExpenses}
              currency={currency}
              compact
              onEdit={onEditExpense}
              onDelete={onDeleteExpense}
              onRecordPayment={onRecordPayment}
              onMarkPaid={onMarkPaid}
            />
          )}
        </div>

        <div className="wedding-card overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-border-warm flex items-center justify-between gap-2 bg-cream/40">
            <div>
              <h3 className="font-display text-lg font-semibold text-maroon-dark">
                Upcoming Payments
              </h3>
              <p className="text-xs text-ink-muted">
                Pending dues & planned costs
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('payments')}
              className="text-xs font-medium text-maroon hover:underline inline-flex items-center gap-1"
            >
              Track <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-4 flex-1">
            {topUpcoming.length === 0 ? (
              <EmptyState
                compact
                icon={CalendarClock}
                title="No upcoming payments"
                description="Plan future expenses or track pending vendor balances here."
                actionLabel="+ Plan Future Expense"
                onAction={onOpenAddFuture}
              />
            ) : (
              <ul className="space-y-2.5">
                {topUpcoming.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl border border-border-warm bg-ivory/60 px-3.5 py-3 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-ink-muted mt-0.5 truncate">
                        {item.kind === 'pending_balance'
                          ? 'Balance Due'
                          : 'Planned Expense'}{' '}
                        • {item.dueDate ? formatDate(item.dueDate) : 'Date TBD'}
                      </p>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <span
                          className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                            item.kind === 'pending_balance'
                              ? 'bg-rose-50 text-rose-800 border-rose-200'
                              : PRIORITY_BADGE_STYLES[item.priority] ||
                                PRIORITY_BADGE_STYLES.Medium
                          }`}
                        >
                          {item.kind === 'pending_balance'
                            ? item.status
                            : `${item.priority} Priority`}
                        </span>
                      </div>
                    </div>
                    <p className="font-display font-bold text-sm text-maroon-dark tabular-nums shrink-0">
                      {formatCurrency(item.amount, currency)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
