export function WeddingMotif({ className = 'w-6 h-6 text-gold' }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M20 3L24.2 15.8L37 20L24.2 24.2L20 37L15.8 24.2L3 20L15.8 15.8L20 3Z"
        stroke="currentColor"
        strokeWidth="1.5"
        fill="currentColor"
        fillOpacity="0.16"
      />
      <circle cx="20" cy="20" r="4" fill="currentColor" />
      <circle cx="20" cy="20" r="9.5" stroke="currentColor" strokeOpacity="0.5" strokeDasharray="2 2.5" />
    </svg>
  );
}

export function GoldDivider({ className = '' }) {
  return (
    <div className={`flex items-center gap-3 ${className}`} aria-hidden="true">
      <div className="h-px flex-1 bg-gradient-to-r from-transparent to-gold/70" />
      <span className="w-2 h-2 rotate-45 bg-gold inline-block shrink-0" />
      <div className="h-px flex-1 bg-gradient-to-l from-transparent to-gold/70" />
    </div>
  );
}
