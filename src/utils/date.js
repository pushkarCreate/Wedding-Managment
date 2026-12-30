/**
 * Returns today's date in YYYY-MM-DD local format.
 */
export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Checks whether a YYYY-MM-DD string represents a valid calendar date.
 */
export function isValidDateString(value) {
  if (!value || typeof value !== 'string') return false;
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const [, year, month, day] = match;
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d);
  return (
    dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d
  );
}

/**
 * Formats YYYY-MM-DD or timestamp into a friendly Indian date, e.g. "24 Nov 2026".
 */
export function formatDate(value, fallback = 'Not set') {
  if (!value) return fallback;
  let dateObj;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    dateObj = new Date(y, m - 1, d);
  } else if (value?.toDate && typeof value.toDate === 'function') {
    dateObj = value.toDate();
  } else {
    dateObj = new Date(value);
  }
  if (!dateObj || Number.isNaN(dateObj.getTime())) return fallback;
  return dateObj.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Computes days remaining from today until target YYYY-MM-DD.
 * Returns null if date is invalid/missing.
 */
export function getDaysUntil(dateString) {
  if (!isValidDateString(dateString)) return null;
  const [y, m, d] = dateString.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function getCountdownLabel(dateString) {
  const days = getDaysUntil(dateString);
  if (days === null) return '';
  if (days > 1) return `${days} days to go`;
  if (days === 1) return 'Tomorrow!';
  if (days === 0) return 'Wedding Day Today!';
  return `${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} since celebration`;
}

/**
 * Sorts YYYY-MM-DD date strings safely.
 */
export function compareDateDesc(a, b) {
  const da = a || '';
  const db = b || '';
  if (da === db) return 0;
  return db.localeCompare(da);
}

export function compareDateAsc(a, b) {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return a.localeCompare(b);
}
