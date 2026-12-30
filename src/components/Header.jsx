import { Menu, Share2, Calendar, Plus, Edit3 } from 'lucide-react';
import { formatDate } from '../utils/date';
import { NAV_ITEMS } from './Sidebar';

export function Header({
  activePage,
  weddingDetails,
  onOpenMobileMenu,
  onOpenShare,
  onOpenEditWedding,
  onQuickAddExpense,
}) {
  const currentNav = NAV_ITEMS.find((n) => n.id === activePage) || NAV_ITEMS[0];

  return (
    <header className="no-print sticky top-0 z-30 bg-ivory/92 backdrop-blur-md border-b border-border-warm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 -ml-1 rounded-xl border border-border-warm bg-white text-maroon hover:bg-cream transition-colors"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="min-w-0">
            <h2 className="font-display text-lg sm:text-xl font-bold text-maroon-dark leading-tight truncate">
              {currentNav.label}
            </h2>
            <button
              type="button"
              onClick={onOpenEditWedding}
              className="hidden sm:inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-maroon transition-colors"
              title="Click to edit wedding details"
            >
              <span className="font-medium truncate max-w-[200px]">
                {weddingDetails?.weddingName || 'Our Family Wedding'}
              </span>
              {weddingDetails?.weddingDate && (
                <>
                  <span className="text-gold-dark">•</span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-gold-dark" />
                    {formatDate(weddingDetails.weddingDate)}
                  </span>
                </>
              )}
              <Edit3 className="w-3 h-3 opacity-60" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenShare}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gold/60 bg-cream text-maroon-dark text-xs sm:text-sm font-medium hover:bg-gold-soft transition-colors"
            title="Share private family link"
          >
            <Share2 className="w-4 h-4 text-gold-dark" />
            <span className="hidden sm:inline">Share Link</span>
          </button>

          <button
            type="button"
            onClick={onQuickAddExpense}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-maroon text-cream text-xs sm:text-sm font-medium hover:bg-maroon-dark transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Add Expense</span>
            <span className="sm:hidden">Add</span>
          </button>
        </div>
      </div>
    </header>
  );
}
