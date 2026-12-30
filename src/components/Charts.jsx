import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import { CHART_COLORS } from '../constants/defaults';
import { formatCurrency } from '../utils/currency';

function WarmTooltip({ active, payload, label, currency }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl bg-white/98 border border-gold/60 shadow-lg px-3.5 py-2.5 text-xs">
      {label && (
        <p className="font-semibold text-maroon-dark mb-1.5">{label}</p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-ink-muted">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: entry.color || entry.payload?.fill }}
              />
              {entry.name}
            </span>
            <span className="font-semibold text-ink tabular-nums">
              {formatCurrency(entry.value, currency)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CategoryDonutChart({ categoryBreakdown = [], currency = 'INR' }) {
  const data = categoryBreakdown
    .filter((item) => item.actualSpent > 0)
    .sort((a, b) => b.actualSpent - a.actualSpent)
    .map((item) => ({
      name: item.category,
      value: item.actualSpent,
    }));

  const total = data.reduce((s, d) => s + d.value, 0);

  if (data.length === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-center text-sm text-ink-muted border border-dashed border-border-warm rounded-xl bg-cream/35 px-4">
        <p className="font-medium text-maroon-dark">No expenses recorded yet</p>
        <p className="text-xs mt-1">Add expenses to visualize your spending breakdown.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 items-center">
      <div className="sm:col-span-3 h-64 relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius="58%"
              outerRadius="86%"
              paddingAngle={2}
              dataKey="value"
              stroke="#FFFFFF"
              strokeWidth={2}
            >
              {data.map((entry, idx) => (
                <Cell
                  key={entry.name}
                  fill={CHART_COLORS[idx % CHART_COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip content={<WarmTooltip currency={currency} />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[10px] uppercase tracking-wider text-ink-soft font-medium">
            Total Spent
          </span>
          <span className="font-display font-bold text-base text-maroon-dark tabular-nums">
            {formatCurrency(total, currency, { compact: true })}
          </span>
        </div>
      </div>

      <div className="sm:col-span-2 space-y-2 max-h-60 overflow-y-auto pr-1">
        {data.map((item, idx) => {
          const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
          return (
            <div key={item.name} className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
                  }}
                />
                <span className="truncate text-ink">{item.name}</span>
              </span>
              <span className="font-medium text-ink-muted tabular-nums shrink-0">
                {pct}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PlannedVsActualChart({
  categoryBreakdown = [],
  currency = 'INR',
  height = 264,
}) {
  const data = categoryBreakdown
    .filter(
      (item) =>
        item.actualSpent > 0 ||
        item.plannedFuture > 0 ||
        item.allocatedBudget > 0
    )
    .sort(
      (a, b) =>
        b.actualSpent + b.plannedFuture - (a.actualSpent + a.plannedFuture)
    )
    .slice(0, 7)
    .map((item) => ({
      name:
        item.category.length > 13
          ? `${item.category.slice(0, 12)}…`
          : item.category,
      fullName: item.category,
      Actual: item.actualSpent,
      Planned: item.plannedFuture,
    }));

  if (data.length === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-center text-sm text-ink-muted border border-dashed border-border-warm rounded-xl bg-cream/35 px-4">
        <p className="font-medium text-maroon-dark">Nothing to compare yet</p>
        <p className="text-xs mt-1">
          Add actual or planned future expenses to compare them side by side.
        </p>
      </div>
    );
  }

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 12, left: 0, bottom: 8 }}
          barGap={4}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#EFE4CE" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: '#6B5F5C' }}
            axisLine={{ stroke: '#E8DCC4' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#6B5F5C' }}
            axisLine={false}
            tickLine={false}
            width={56}
            tickFormatter={(v) => formatCurrency(v, currency, { compact: true })}
          />
          <Tooltip
            content={<WarmTooltip currency={currency} />}
            cursor={{ fill: 'rgba(212, 175, 55, 0.09)' }}
          />
          <Legend
            wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }}
            iconType="circle"
          />
          <Bar
            dataKey="Actual"
            fill="#800020"
            radius={[6, 6, 0, 0]}
            maxBarSize={32}
          />
          <Bar
            dataKey="Planned"
            fill="#D4AF37"
            radius={[6, 6, 0, 0]}
            maxBarSize={32}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function FunctionSpendChart({
  functionBreakdown = [],
  currency = 'INR',
  height = 264,
}) {
  const data = functionBreakdown
    .filter((item) => item.actualSpent > 0 || item.plannedFuture > 0)
    .map((item) => ({
      name: item.fn,
      Actual: item.actualSpent,
      Planned: item.plannedFuture,
    }));

  if (data.length === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-center text-sm text-ink-muted border border-dashed border-border-warm rounded-xl bg-cream/35 px-4">
        <p className="font-medium text-maroon-dark">No function data yet</p>
        <p className="text-xs mt-1">Assign expenses to Haldi, Mehendi, Sangeet, or Wedding.</p>
      </div>
    );
  }

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 8, right: 16, left: 10, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#EFE4CE" horizontal={false} />
          <XAxis
            type="number"
            tick={{ fontSize: 11, fill: '#6B5F5C' }}
            axisLine={{ stroke: '#E8DCC4' }}
            tickLine={false}
            tickFormatter={(v) => formatCurrency(v, currency, { compact: true })}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={110}
            tick={{ fontSize: 11, fill: '#292323' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            content={<WarmTooltip currency={currency} />}
            cursor={{ fill: 'rgba(212, 175, 55, 0.09)' }}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} iconType="circle" />
          <Bar
            dataKey="Actual"
            fill="#A52A2A"
            radius={[0, 6, 6, 0]}
            barSize={16}
          />
          <Bar
            dataKey="Planned"
            fill="#D4AF37"
            radius={[0, 6, 6, 0]}
            barSize={16}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
