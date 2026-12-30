export const DEFAULT_CATEGORIES = [
  'Venue and Hall',
  'Catering and Food',
  'Decoration',
  'Photography and Videography',
  'Clothing',
  'Jewellery',
  'Makeup and Salon',
  'Invitations',
  'DJ and Entertainment',
  'Transportation',
  'Accommodation',
  'Gifts',
  'Religious Ceremonies',
  'Miscellaneous',
];

export const DEFAULT_FUNCTIONS = [
  'Haldi',
  'Mehendi',
  'Sangeet',
  'Wedding Ceremony',
  'Reception',
  'Other',
];

export const PAYMENT_METHODS = [
  'Cash',
  'UPI',
  'Bank Transfer',
  'Card',
  'Other',
];

export const PAYMENT_STATUSES = [
  'Paid',
  'Partially Paid',
  'Unpaid',
];

export const PRIORITIES = ['High', 'Medium', 'Low'];

export const CURRENCY_OPTIONS = [
  { code: 'INR', symbol: '₹', label: 'Indian Rupee (₹)', locale: 'en-IN' },
  { code: 'USD', symbol: '$', label: 'US Dollar ($)', locale: 'en-US' },
  { code: 'GBP', symbol: '£', label: 'British Pound (£)', locale: 'en-GB' },
  { code: 'EUR', symbol: '€', label: 'Euro (€)', locale: 'en-IE' },
  { code: 'AED', symbol: 'AED ', label: 'UAE Dirham (AED)', locale: 'en-AE' },
];

export const DEFAULT_WEDDING_DETAILS = {
  weddingName: 'Our Family Wedding',
  weddingDate: '',
  totalBudget: 0,
  currency: 'INR',
  categoryBudgets: {},
};

// Elegant festive palette aligned with Deep Maroon, Royal Red, Gold & warm tones
export const CHART_COLORS = [
  '#800020', // Deep Maroon
  '#D4AF37', // Gold
  '#A52A2A', // Royal Red
  '#C97B2B', // Marigold Saffron
  '#5C0017', // Dark Wine
  '#B8860B', // Dark Goldenrod
  '#9E3A4B', // Rose Maroon
  '#7A5C38', // Antique Bronze
  '#D98A6C', // Terracotta
  '#6E1E4A', // Plum
  '#C7A252', // Champagne Gold
  '#8B4513', // Sandalwood
  '#B24C63', // Lotus Pink
  '#4A3B36', // Espresso
];

export const PRIORITY_BADGE_STYLES = {
  High: 'bg-red-50 text-red-800 border-red-200',
  Medium: 'bg-amber-50 text-amber-800 border-amber-200',
  Low: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

export const STATUS_BADGE_STYLES = {
  Paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  'Partially Paid': 'bg-amber-50 text-amber-800 border-amber-200',
  Unpaid: 'bg-rose-50 text-rose-800 border-rose-200',
  Planned: 'bg-gold-soft text-maroon-dark border-border-warm',
  Converted: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};
