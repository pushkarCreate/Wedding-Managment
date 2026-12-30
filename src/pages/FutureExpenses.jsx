import { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  CalendarClock,
  ArrowRightLeft,
  Edit3,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import {
  PRIORITIES,
  PRIORITY_BADGE_STYLES,
  STATUS_BADGE_STYLES,
} from '../constants/defaults';
import { formatCurrency } from '../utils/currency';
import { formatDate } from '../utils/date';

export function FutureExpenses({
  futureExpenses = [],
  categories = [],
  currency = 'INR',
  onOpenAdd,
  onEdit,
  onDelete,
  onConvert,
}) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [showConverted, setShowConverted] = useState(false);

  const activeItems = useMemo(
    () => futureExpenses.filter((f) => f.status !== 'Converted'),
    [futureExpenses]
  );
  const convertedItems = useMemo(
    () => futureExpenses.filter((f) => f.status === 'Converted'),
    [futureExpenses]
  );

  const activeExpectedTotal = activeItems.reduce(
    (s, f) => s + (Number(f.expectedAmount) || 0),
    0
  );

  const visibleList = useMemo(() => {
    const source = showConverted ? convertedItems : activeItems;
    const q = search.trim().toLowerCase();
    return source.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter)
        return false;
      if (priorityFilter !== 'All' && item.priority !== priorityFilter)
        return false;
      if (q) {
        const hay = `${item.title} ${item.category} ${item.vendorName || ''} ${
          item.function || ''
        } ${item.notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    showConverted,
    activeItems,
    convertedItems,
    search,
    categoryFilter,
    priorityFilter,
  ]);

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-maroon-dark">
            Future Planned Expenses
          </h2>
          <p className="text-sm text-ink-muted">
            Estimate upcoming wedding costs and convert them to actual expenses once completed — zero double counting.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAdd}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-maroon text-cream text-sm font-medium hover:bg-maroon-dark transition-colors shadow-sm shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Future Expense
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="wedding-card p-4">
          <p className="text-[11px] uppercase tracking-wider text-ink-soft font-semibold">
            Active Planned Total
          </p>
          <p className="font-display text-2xl font-bold text-maroon-dark mt-1 tabular-nums">
            {formatCurrency(activeExpectedTotal, currency)}
          </p>
        </div>
        <div className="wedding-card p-4">
          <p className="text-[11px] uppercase tracking-wider text-ink-soft font-semibold">
            Pending Items
          </p>
          <p className="font-display text-2xl font-bold text-ink mt-1">
            {activeItems.length}
          </p>
        </div>
        <div className="wedding-card p-4">
          <p className="text-[11px] uppercase tracking-wider text-ink-soft font-semibold">
            Converted to Actual
          </p>
          <p className="font-display text-2xl font-bold text-emerald-700 mt-1">
            {convertedItems.length}
          </p>
        </div>
      </div>

      {/* Filters + Tabs */}
      <div className="wedding-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-xl bg-cream border border-border-warm">
            <button
              type="button"
              onClick={() => setShowConverted(false)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                !showConverted
                  ? 'bg-maroon text-cream shadow-sm'
                  : 'text-ink-muted hover:text-maroon'
              }`}
            >
              Planned ({activeItems.length})
            </button>
            <button
              type="button"
              onClick={() => setShowConverted(true)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                showConverted
                  ? 'bg-maroon text-cream shadow-sm'
                  : 'text-ink-muted hover:text-maroon'
              }`}
            >
              Converted ({convertedItems.length})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              className="input-warm pl-9"
              placeholder="Search planned expenses..."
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
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
          >
            <option value="All">All Priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p} Priority
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Items Table / Cards */}
      <div className="wedding-card overflow-hidden">
        {visibleList.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={showConverted ? CheckCircle2 : CalendarClock}
              title={
                showConverted
                  ? 'No converted expenses yet'
                  : 'No planned future expenses'
              }
              description={
                showConverted
                  ? 'When you mark a planned expense as completed, its conversion history appears here.'
                  : 'Add expected costs like bridal shopping, pandit ji dakshina, or return gifts to plan ahead.'
              }
              actionLabel={!showConverted ? '+ Add Future Expense' : undefined}
              onAction={!showConverted ? onOpenAdd : undefined}
            />
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border-warm bg-cream/70 text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                    <th className="py-3 px-4 font-semibold">Expense Title</th>
                    <th className="py-3 px-4 font-semibold">Category</th>
                    <th className="py-3 px-4 font-semibold text-right">
                      Expected Amount
                    </th>
                    <th className="py-3 px-4 font-semibold">Expected Date</th>
                    <th className="py-3 px-4 font-semibold">Priority</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-warm/65 text-sm">
                  {visibleList.map((item) => {
                    const isConverted = item.status === 'Converted';
                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-cream/40 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-ink">{item.title}</p>
                          <p className="text-xs text-ink-soft">
                            {item.function || 'Other'}
                            {item.vendorName ? ` • ${item.vendorName}` : ''}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs bg-ivory border border-border-warm text-ink-muted whitespace-nowrap">
                            {item.category}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                          <p className="font-semibold text-maroon-dark">
                            {formatCurrency(item.expectedAmount, currency)}
                          </p>
                          {isConverted && item.actualAmount !== undefined && (
                            <p className="text-[11px] text-emerald-700">
                              Actual: {formatCurrency(item.actualAmount, currency)}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-ink-muted whitespace-nowrap">
                          {formatDate(item.expectedDate, 'TBD')}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                              PRIORITY_BADGE_STYLES[item.priority] ||
                              PRIORITY_BADGE_STYLES.Medium
                            }`}
                          >
                            {item.priority || 'Medium'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                              STATUS_BADGE_STYLES[item.status] ||
                              STATUS_BADGE_STYLES.Planned
                            }`}
                          >
                            {item.status || 'Planned'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {!isConverted && (
                              <button
                                type="button"
                                onClick={() => onConvert(item)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800 transition-colors"
                                title="Convert to Actual Expense"
                              >
                                <ArrowRightLeft className="w-3.5 h-3.5" />
                                Convert
                              </button>
                            )}
                            {!isConverted && (
                              <button
                                type="button"
                                onClick={() => onEdit(item)}
                                className="p-1.5 rounded-lg text-maroon hover:bg-maroon/10 transition-colors"
                                title="Edit planned expense"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onDelete(item)}
                              className="p-1.5 rounded-lg text-rose-700 hover:bg-rose-50 transition-colors"
                              title="Delete planned expense"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-border-warm">
              {visibleList.map((item) => {
                const isConverted = item.status === 'Converted';
                return (
                  <div key={item.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-ink">
                          {item.title}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {item.category} • {item.function}
                        </p>
                      </div>
                      <p className="font-display font-bold text-base text-maroon-dark tabular-nums shrink-0">
                        {formatCurrency(item.expectedAmount, currency)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                          PRIORITY_BADGE_STYLES[item.priority] ||
                          PRIORITY_BADGE_STYLES.Medium
                        }`}
                      >
                        {item.priority}
                      </span>
                      <span className="text-ink-soft">
                        Expected: {formatDate(item.expectedDate, 'TBD')}
                      </span>
                    </div>
                    {isConverted && item.actualAmount !== undefined && (
                      <p className="text-xs text-emerald-700 font-medium">
                        Converted — Actual Spent:{' '}
                        {formatCurrency(item.actualAmount, currency)}
                      </p>
                    )}
                    <div className="flex items-center gap-2 pt-1">
                      {!isConverted && (
                        <button
                          type="button"
                          onClick={() => onConvert(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-medium"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                          Convert to Actual Expense
                        </button>
                      )}
                      <div className="ml-auto flex items-center gap-1">
                        {!isConverted && (
                          <button
                            type="button"
                            onClick={() => onEdit(item)}
                            className="p-1.5 rounded-lg text-maroon bg-maroon/5"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDelete(item)}
                          className="p-1.5 rounded-lg text-rose-700 bg-rose-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
