import { WeddingMotif } from './Ornament';

export function LoadingScreen({ message = 'Loading your family wedding ledger...' }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-ivory subtle-motif-bg p-6">
      <div className="wedding-card px-10 py-9 flex flex-col items-center text-center max-w-sm">
        <div className="w-14 h-14 rounded-full bg-maroon flex items-center justify-center shadow-lg mb-4 animate-pulse">
          <WeddingMotif className="w-8 h-8 text-gold" />
        </div>
        <h2 className="font-display text-xl font-semibold text-maroon-dark">
          VivahLedger
        </h2>
        <p className="text-sm text-ink-muted mt-1.5">{message}</p>
        <div className="mt-5 w-44 h-1.5 bg-gold-soft rounded-full overflow-hidden">
          <div className="h-full w-1/2 bg-gradient-to-r from-maroon via-gold to-maroon rounded-full animate-[fadeSlideUp_1s_ease-in-out_infinite_alternate]" />
        </div>
      </div>
    </div>
  );
}
