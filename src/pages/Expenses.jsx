import { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Filter,
  RotateCcw,
  ReceiptIndianRupee,
  Download,
} from 'lucide-react';
import { ExpenseTable } from '../components/ExpenseTable';
import { EmptyState } from '../components/EmptyState';
import { PAYMENT_STATUSES } from '../constants/defaults';
import { formatCurrency } from '../utils/currency';
import { getExpensePaidAmount } from '../utils/calculations';

export function Expenses({
  expenses = [],
  categories = [],
  functions = [],
  currency = 'INR',
  onOpenAdd,
  onEdit,
  onDelete,
  onRecordPayment,
  onMarkPaid,
  onExportCsv,
}) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [functionFilter, setFunctionFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((exp) => {
      if (categoryFilter !== 'All' && exp.category !== categoryFilter)
        return false;
      if (functionFilter !== 'All' && exp.function !== functionFilter)
        return false;
      if (statusFilter !== 'All' && exp.paymentStatus !== statusFilter)
        return false;
      if (dateFrom && exp.date && exp.date < dateFrom) return false;
      if (dateTo && exp.date && exp.date > dateTo) return false;
      if (q) {
        const hay = `${exp.title} ${exp.category} ${exp.vendorName || ''} ${
          exp.paidBy || ''
        } ${exp.function || ''} ${exp.notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [expenses, search, categoryFilter, functionFilter, statusFilter, dateFrom, dateTo]);

  const filteredTotal = filtered.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const filteredPaid = filtered.reduce((s, e) => s + getExpensePaidAmount(e), 0);
  const filteredPending = Math.max(0, filteredTotal - filteredPaid);

  const hasFilters =
    search ||
    categoryFilter !== 'All' ||
    functionFilter !== 'All' ||
    statusFilter !== 'All' ||
    dateFrom ||
    dateTo;

  const resetFilters = () => {
    setSearch('');
    setCategoryFilter('All');
    setFunctionFilter('All');
    setStatusFilter('All');
    setDateFrom('');
    setDateTo('');
  };

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Top Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-maroon-dark">
            All Wedding Expenses
          </h2>
          <p className="text-sm text-ink-muted">
            Add, edit, filter, and manage every actual expense in one place.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gold/60 bg-cream text-maroon-dark text-sm font-medium hover:bg-gold-soft transition-colors"
          >
            <Download className="w-4 h-4 text-gold-dark" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onOpenAdd}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-maroon text-cream text-sm font-medium hover:bg-maroon-dark transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Expense
          </button>
        </div>
      </div>

      {/* Filters Card */}
      <div className="wedding-card p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-maroon-dark">
            <Filter className="w-3.5 h-3.5 text-gold-dark" />
            Search & Filter
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-maroon hover:underline"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset filters
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              className="input-warm pl-9"
              placeholder="Search title, vendor, paid by..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="input-warm"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="All">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            className="input-warm"
            value={functionFilter}
            onChange={(e) => setFunctionFilter(e.target.value)}
            aria-label="Filter by wedding function"
          >
            <option value="All">All Functions</option>
            {functions.map((fn) => (
              <option key={fn} value={fn}>
                {fn}
              </option>
            ))}
          </select>

          <select
            className="input-warm"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by payment status"
          >
            <option value="All">All Statuses</option>
            {PAYMENT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <div className="flex gap-1.5">
            <input
              type="date"
              className="input-warm px-2 text-xs"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="From date"
              title="From date"
            />
            <input
              type="date"
              className="input-warm px-2 text-xs"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="To date"
              title="To date"
            />
          </div>
        </div>

        {/* Live Filtered Totals Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-warm/70 text-xs text-ink-muted">
          <span>
            Showing <strong className="text-ink">{filtered.length}</strong> of{' '}
            {expenses.length} expenses
          </span>
          <div className="flex flex-wrap items-center gap-4 tabular-nums">
            <span>
              Total:{' '}
              <strong className="text-maroon-dark">
                {formatCurrency(filteredTotal, currency)}
              </strong>
            </span>
            <span>
              Paid:{' '}
              <strong className="text-emerald-700">
                {formatCurrency(filteredPaid, currency)}
              </strong>
            </span>
            <span>
              Pending:{' '}
              <strong className="text-rose-700">
                {formatCurrency(filteredPending, currency)}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Expense List */}
      <div className="wedding-card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={ReceiptIndianRupee}
              title={
                expenses.length === 0
                  ? 'No expenses recorded yet'
                  : 'No matching expenses found'
              }
              description={
                expenses.length === 0
                  ? 'Click "+ Add Expense" to record your first venue booking, shopping bill, or payment.'
                  : 'Try adjusting your search query or clearing the active filters.'
              }
              actionLabel={expenses.length === 0 ? '+ Add Expense' : 'Reset Filters'}
              onAction={expenses.length === 0 ? onOpenAdd : resetFilters}
            />
          </div>
        ) : (
          <ExpenseTable
            expenses={filtered}
            currency={currency}
            onEdit={onEdit}
            onDelete={onDelete}
            onRecordPayment={onRecordPayment}
            onMarkPaid={onMarkPaid}
          />
        )}
      </div>
    </div>
  );
}
