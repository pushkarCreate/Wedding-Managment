import {
  LayoutDashboard,
  ReceiptIndianRupee,
  CalendarClock,
  PiggyBank,
  WalletCards,
  Sparkles,
  BarChart3,
  Settings,
  X,
  Cloud,
  HardDrive,
} from 'lucide-react';
import { WeddingMotif } from './Ornament';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'expenses', label: 'All Expenses', shortLabel: 'Expenses', icon: ReceiptIndianRupee },
  { id: 'future', label: 'Future Expenses', shortLabel: 'Planned', icon: CalendarClock },
  { id: 'budget', label: 'Budget Management', shortLabel: 'Budget', icon: PiggyBank },
  { id: 'payments', label: 'Payments', shortLabel: 'Payments', icon: WalletCards },
  { id: 'functions', label: 'Wedding Functions', shortLabel: 'Functions', icon: Sparkles },
  { id: 'reports', label: 'Reports', shortLabel: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

export function Sidebar({
  activePage,
  onNavigate,
  mobileOpen,
  onCloseMobile,
  isFirebaseLive,
  weddingName,
}) {
  const renderNavList = (closeAfter = false) => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Primary">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activePage === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              onNavigate(item.id);
              if (closeAfter) onCloseMobile?.();
            }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all text-left ${
              isActive
                ? 'bg-gold text-maroon-dark shadow-md'
                : 'text-cream/85 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Icon
              className={`w-[18px] h-[18px] shrink-0 ${
                isActive ? 'text-maroon-dark' : 'text-gold-light'
              }`}
            />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );

  const brandHeader = (
    <div className="px-5 py-5 border-b border-gold/25 flex items-center justify-between gap-2">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-gold/15 border border-gold/50 flex items-center justify-center shrink-0">
          <WeddingMotif className="w-6 h-6 text-gold" />
        </div>
        <div className="min-w-0">
          <h1 className="font-display text-lg font-bold text-gold-light leading-tight tracking-wide">
            VivahLedger
          </h1>
          <p className="text-[11px] text-cream/70 truncate">
            {weddingName || 'Family Expense Tracker'}
          </p>
        </div>
      </div>
      {mobileOpen && (
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-cream/80 hover:bg-white/10"
          aria-label="Close menu"
        >
          <X className="w-5 h-5" />
        </button>
      )}
    </div>
  );

  const statusFooter = (
    <div className="px-4 py-3.5 border-t border-gold/20">
      <div
        className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs border ${
          isFirebaseLive
            ? 'bg-emerald-950/40 border-emerald-400/30 text-emerald-200'
            : 'bg-black/20 border-gold/30 text-gold-light'
        }`}
      >
        {isFirebaseLive ? (
          <Cloud className="w-4 h-4 shrink-0 text-emerald-300" />
        ) : (
          <HardDrive className="w-4 h-4 shrink-0 text-gold" />
        )}
        <div className="min-w-0">
          <p className="font-medium leading-tight">
            {isFirebaseLive ? 'Firestore Live Sync' : 'Local Mode Active'}
          </p>
          <p className="text-[10px] opacity-75 leading-tight mt-0.5 truncate">
            {isFirebaseLive
              ? 'Synced across family devices'
              : 'Add .env to enable cloud sync'}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-gradient-to-b from-maroon-dark via-maroon to-maroon-dark text-cream shadow-xl z-40 border-r border-gold/30">
        {brandHeader}
        {renderNavList(false)}
        {statusFooter}
      </aside>

      {/* Mobile Collapsible Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-ink/55 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative flex flex-col w-72 max-w-[82vw] bg-gradient-to-b from-maroon-dark via-maroon to-maroon-dark text-cream shadow-2xl border-r border-gold/30">
            {brandHeader}
            {renderNavList(true)}
            {statusFooter}
          </aside>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="no-print fixed bottom-0 inset-x-0 z-40 lg:hidden bg-white/95 backdrop-blur-md border-t border-border-warm shadow-[0_-4px_20px_rgba(128,0,32,0.08)]"
      >
        <div className="grid grid-cols-5 h-16">
          {[
            NAV_ITEMS[0], // Dashboard
            NAV_ITEMS[1], // Expenses
            NAV_ITEMS[2], // Future
            NAV_ITEMS[4], // Payments
            NAV_ITEMS[6], // Reports
          ].map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  isActive ? 'text-maroon' : 'text-ink-soft hover:text-ink'
                }`}
              >
                <span
                  className={`p-1.5 rounded-xl transition-colors ${
                    isActive ? 'bg-gold-soft text-maroon' : ''
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" />
                </span>
                <span className="leading-none">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
