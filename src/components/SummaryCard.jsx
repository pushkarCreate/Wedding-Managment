export function SummaryCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'maroon',
  badge,
  badgeTone = 'neutral',
}) {
  const accentMap = {
    maroon: {
      topBar: 'from-maroon to-royal',
      iconBg: 'bg-maroon/10 text-maroon border-maroon/15',
      valueColor: 'text-maroon-dark',
    },
    royal: {
      topBar: 'from-royal to-maroon-light',
      iconBg: 'bg-royal/10 text-royal border-royal/15',
      valueColor: 'text-ink',
    },
    gold: {
      topBar: 'from-gold-dark to-gold',
      iconBg: 'bg-gold-soft text-gold-dark border-gold/40',
      valueColor: 'text-ink',
    },
    emerald: {
      topBar: 'from-emerald-700 to-emerald-500',
      iconBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      valueColor: 'text-emerald-900',
    },
    danger: {
      topBar: 'from-rose-700 to-red-500',
      iconBg: 'bg-rose-50 text-rose-700 border-rose-200',
      valueColor: 'text-rose-800',
    },
  };

  const badgeToneMap = {
    neutral: 'bg-cream text-ink-muted border-border-warm',
    good: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    warn: 'bg-amber-50 text-amber-800 border-amber-200',
    danger: 'bg-rose-50 text-rose-800 border-rose-200',
  };

  const style = accentMap[accent] || accentMap.maroon;

  return (
    <div className="wedding-card overflow-hidden flex flex-col">
      <div className={`h-1 w-full bg-gradient-to-r ${style.topBar}`} />
      <div className="p-5 flex-1 flex flex-col justify-between gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
              {title}
            </p>
            <p
              className={`font-display text-2xl sm:text-[1.7rem] font-bold tracking-tight mt-1.5 tabular-nums ${style.valueColor}`}
            >
              {value}
            </p>
          </div>
          {Icon && (
            <div
              className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${style.iconBg}`}
            >
              <Icon className="w-5 h-5" />
            </div>
          )}
        </div>

        {(subtitle || badge) && (
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-border-warm/70">
            <span className="text-xs text-ink-muted leading-snug">
              {subtitle}
            </span>
            {badge && (
              <span
                className={`text-[11px] font-medium px-2 py-0.5 rounded-full border whitespace-nowrap shrink-0 ${
                  badgeToneMap[badgeTone] || badgeToneMap.neutral
                }`}
              >
                {badge}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
