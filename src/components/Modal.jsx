import { useEffect } from 'react';
import { X } from 'lucide-react';

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-xl',
}) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-[70] flex items-center justify-center p-4 bg-ink/50 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-heading"
    >
      <div
        className={`animate-scale-in relative w-full ${maxWidth} max-h-[92vh] flex flex-col rounded-2xl bg-white border border-gold/50 shadow-2xl overflow-hidden`}
      >
        <div className="h-1 w-full bg-gradient-to-r from-maroon via-gold to-maroon shrink-0" />
        <div className="flex items-start justify-between gap-4 px-6 py-4 bg-cream/60 border-b border-border-warm shrink-0">
          <div>
            <h2
              id="modal-heading"
              className="font-display text-xl font-semibold text-maroon-dark leading-tight"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-ink-muted mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-gold-soft hover:text-maroon transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5 flex-1">{children}</div>
      </div>
    </div>
  );
}
