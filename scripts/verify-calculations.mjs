import assert from 'node:assert/strict';
import {
  calculateSummary,
  calculateCategoryBreakdown,
  calculateFunctionBreakdown,
  getExpensePaidAmount,
  getExpenseRemainingAmount,
  derivePaymentStatus,
  getUpcomingPayments,
} from '../src/utils/calculations.js';

// 1. Test installment math (e.g., Wedding Hall ₹1,00,000, paid ₹40,000 => ₹60,000 remaining)
const hall = {
  id: 'e1',
  title: 'Wedding Hall',
  category: 'Venue and Hall',
  function: 'Wedding Ceremony',
  amount: 100000,
  amountPaid: 40000,
  paymentStatus: 'Partially Paid',
  date: '2026-11-20',
};
assert.equal(getExpensePaidAmount(hall), 40000);
assert.equal(getExpenseRemainingAmount(hall), 60000);
assert.equal(derivePaymentStatus(100000, 40000), 'Partially Paid');
assert.equal(derivePaymentStatus(100000, 100000), 'Paid');
assert.equal(derivePaymentStatus(100000, 0), 'Unpaid');

// 2. Test future-to-actual conversion prevents double counting:
// Planned ₹50,000 converted to actual ₹45,000 must show ₹45,000 actual and ₹0 active future!
const convertedExpense = {
  id: 'e2',
  title: 'Bridal Lehenga',
  category: 'Clothing',
  function: 'Wedding Ceremony',
  amount: 45000,
  amountPaid: 45000,
  paymentStatus: 'Paid',
  date: '2026-11-25',
  sourceFutureExpenseId: 'f1',
};
const futureList = [
  {
    id: 'f1',
    title: 'Bridal Lehenga',
    category: 'Clothing',
    function: 'Wedding Ceremony',
    expectedAmount: 50000,
    status: 'Converted',
    actualAmount: 45000,
  },
  {
    id: 'f2',
    title: 'Pandit Ji Dakshina',
    category: 'Religious Ceremonies',
    function: 'Wedding Ceremony',
    expectedAmount: 21000,
    status: 'Planned',
    priority: 'High',
  },
];

const weddingDetails = {
  totalBudget: 200000,
  categoryBudgets: {
    'Venue and Hall': 120000,
    Clothing: 40000,
  },
};

const summary = calculateSummary(weddingDetails, [hall, convertedExpense], futureList);
assert.equal(summary.totalActualExpenses, 145000, 'Total actual must be 1,00,000 + 45,000');
assert.equal(summary.totalFutureExpenses, 21000, 'Converted future item must NOT be counted');
assert.equal(summary.remainingBudget, 55000, 'Remaining = 2,00,000 - 1,45,000');
assert.equal(summary.projectedSpending, 166000, 'Projected = 1,45,000 + 21,000');
assert.equal(summary.totalPaid, 85000, 'Paid = 40,000 + 45,000');
assert.equal(summary.totalPending, 60000, 'Pending = 60,000');
assert.equal(summary.utilizationPct, 72.5);
assert.equal(summary.activeFutureCount, 1);
assert.equal(summary.convertedFutureCount, 1);

// 3. Test category warning thresholds (75%+, 90%+, >100%)
const catRows = calculateCategoryBreakdown(
  ['Venue and Hall', 'Clothing'],
  [hall, convertedExpense],
  futureList,
  weddingDetails.categoryBudgets
);
const venueRow = catRows.find((r) => r.category === 'Venue and Hall');
const clothingRow = catRows.find((r) => r.category === 'Clothing');
assert.equal(venueRow.alertLevel, 'warning', '100k / 120k = 83.3% => warning');
assert.equal(clothingRow.alertLevel, 'exceeded', '45k / 40k = 112.5% => exceeded');

// 4. Test function breakdown
const fnRows = calculateFunctionBreakdown(
  ['Haldi', 'Wedding Ceremony'],
  [hall, convertedExpense],
  futureList
);
const ceremonyRow = fnRows.find((r) => r.fn === 'Wedding Ceremony');
assert.equal(ceremonyRow.actualSpent, 145000);
assert.equal(ceremonyRow.plannedFuture, 21000);

// 5. Test upcoming payments excludes converted future expenses
const upcoming = getUpcomingPayments([hall, convertedExpense], futureList);
assert.equal(upcoming.length, 2, 'Only 1 pending balance + 1 active planned item');

console.log('ALL FINANCIAL CALCULATION CHECKS PASSED');
