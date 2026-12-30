import { WeddingMotif } from './Ornament';

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  compact = false,
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-gold/60 bg-cream/45 ${
        compact ? 'px-5 py-8' : 'px-6 py-12'
      }`}
    >
      <div className="w-12 h-12 rounded-full bg-gold-soft border border-gold/40 flex items-center justify-center text-maroon mb-3">
        {Icon ? <Icon className="w-6 h-6" /> : <WeddingMotif className="w-6 h-6 text-gold-dark" />}
      </div>
      <h3 className="font-display text-lg font-semibold text-maroon-dark">
        {title}
      </h3>
      {description && (
        <p className="text-sm text-ink-muted max-w-md mt-1 leading-relaxed">
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-maroon text-cream text-sm font-medium hover:bg-maroon-dark transition-colors shadow-sm"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
