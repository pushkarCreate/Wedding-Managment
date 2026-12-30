/**
 * Pure financial calculations for VivahLedger.
 * No side effects, safe for Node.js verification tests and React hooks.
 */

export function roundMoney(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100) / 100;
}

/**
 * Derives normalized paid amount for a single expense, ensuring it never exceeds total amount or drops below 0.
 */
export function getExpensePaidAmount(expense) {
  const total = Math.max(0, Number(expense?.amount) || 0);
  if (expense?.paymentStatus === 'Paid') return total;
  if (expense?.paymentStatus === 'Unpaid') {
    const explicitPaid = Number(expense?.amountPaid);
    return Number.isFinite(explicitPaid) && explicitPaid > 0
      ? Math.min(explicitPaid, total)
      : 0;
  }
  const paid = Number(expense?.amountPaid);
  if (!Number.isFinite(paid) || paid < 0) return 0;
  return Math.min(paid, total);
}

/**
 * Derives remaining balance owed for a single expense.
 */
export function getExpenseRemainingAmount(expense) {
  const total = Math.max(0, Number(expense?.amount) || 0);
  const paid = getExpensePaidAmount(expense);
  return roundMoney(Math.max(0, total - paid));
}

/**
 * Derives accurate payment status from total amount and paid amount.
 */
export function derivePaymentStatus(totalAmount, amountPaid) {
  const total = Math.max(0, Number(totalAmount) || 0);
  const paid = Math.max(0, Number(amountPaid) || 0);
  if (total > 0 && paid >= total - 0.005) return 'Paid';
  if (paid > 0.005) return 'Partially Paid';
  return 'Unpaid';
}

/**
 * Returns active (not yet converted) future expenses.
 */
export function getActiveFutureExpenses(futureExpenses = []) {
  return futureExpenses.filter((item) => item?.status !== 'Converted');
}

/**
 * Computes warning tier from utilization percentage.
 */
export function getBudgetAlertLevel(utilizationPct) {
  if (utilizationPct > 100) return 'exceeded';
  if (utilizationPct >= 90) return 'critical';
  if (utilizationPct >= 75) return 'warning';
  return 'healthy';
}

/**
 * Computes headline dashboard and report financial summary.
 */
export function calculateSummary(weddingDetails, expenses = [], futureExpenses = []) {
  const totalBudget = Math.max(0, Number(weddingDetails?.totalBudget) || 0);

  let totalActualExpenses = 0;
  let totalPaid = 0;
  let totalPending = 0;

  for (const exp of expenses) {
    const amount = Math.max(0, Number(exp?.amount) || 0);
    const paid = getExpensePaidAmount(exp);
    const remaining = Math.max(0, amount - paid);
    totalActualExpenses += amount;
    totalPaid += paid;
    totalPending += remaining;
  }

  const activeFutureExpenses = getActiveFutureExpenses(futureExpenses);
  const totalFutureExpenses = activeFutureExpenses.reduce(
    (sum, item) => sum + Math.max(0, Number(item?.expectedAmount) || 0),
    0
  );

  const remainingBudget = roundMoney(totalBudget - totalActualExpenses);
  const projectedSpending = roundMoney(totalActualExpenses + totalFutureExpenses);
  const projectedRemaining = roundMoney(totalBudget - projectedSpending);
  const utilizationPct =
    totalBudget > 0 ? roundMoney((totalActualExpenses / totalBudget) * 100) : 0;
  const projectedUtilizationPct =
    totalBudget > 0 ? roundMoney((projectedSpending / totalBudget) * 100) : 0;

  return {
    totalBudget: roundMoney(totalBudget),
    totalActualExpenses: roundMoney(totalActualExpenses),
    totalFutureExpenses: roundMoney(totalFutureExpenses),
    remainingBudget,
    projectedSpending,
    projectedRemaining,
    totalPaid: roundMoney(totalPaid),
    totalPending: roundMoney(totalPending),
    utilizationPct,
    projectedUtilizationPct,
    alertLevel: totalBudget > 0 ? getBudgetAlertLevel(utilizationPct) : 'none',
    projectedAlertLevel:
      totalBudget > 0 ? getBudgetAlertLevel(projectedUtilizationPct) : 'none',
    expenseCount: expenses.length,
    activeFutureCount: activeFutureExpenses.length,
    convertedFutureCount: futureExpenses.length - activeFutureExpenses.length,
  };
}

/**
 * Aggregates actual expenses, planned future expenses, and budget allocation per category.
 */
export function calculateCategoryBreakdown(
  categories = [],
  expenses = [],
  futureExpenses = [],
  categoryBudgets = {}
) {
  const map = new Map();

  const ensure = (name) => {
    const key = (name || 'Miscellaneous').trim() || 'Miscellaneous';
    if (!map.has(key)) {
      map.set(key, {
        category: key,
        allocatedBudget: Math.max(0, Number(categoryBudgets?.[key]) || 0),
        actualSpent: 0,
        plannedFuture: 0,
        paid: 0,
        pending: 0,
        expenseCount: 0,
        futureCount: 0,
      });
    }
    return map.get(key);
  };

  for (const cat of categories) {
    ensure(typeof cat === 'string' ? cat : cat?.name);
  }

  for (const [catName, val] of Object.entries(categoryBudgets || {})) {
    const row = ensure(catName);
    row.allocatedBudget = Math.max(0, Number(val) || 0);
  }

  for (const exp of expenses) {
    const row = ensure(exp?.category);
    const amount = Math.max(0, Number(exp?.amount) || 0);
    const paid = getExpensePaidAmount(exp);
    row.actualSpent += amount;
    row.paid += paid;
    row.pending += Math.max(0, amount - paid);
    row.expenseCount += 1;
  }

  for (const future of getActiveFutureExpenses(futureExpenses)) {
    const row = ensure(future?.category);
    row.plannedFuture += Math.max(0, Number(future?.expectedAmount) || 0);
    row.futureCount += 1;
  }

  return Array.from(map.values()).map((row) => {
    const remaining = roundMoney(row.allocatedBudget - row.actualSpent);
    const utilizationPct =
      row.allocatedBudget > 0
        ? roundMoney((row.actualSpent / row.allocatedBudget) * 100)
        : row.actualSpent > 0
        ? 0
        : 0;
    const totalProjected = roundMoney(row.actualSpent + row.plannedFuture);
    return {
      ...row,
      allocatedBudget: roundMoney(row.allocatedBudget),
      actualSpent: roundMoney(row.actualSpent),
      plannedFuture: roundMoney(row.plannedFuture),
      totalProjected,
      paid: roundMoney(row.paid),
      pending: roundMoney(row.pending),
      remaining,
      utilizationPct,
      alertLevel:
        row.allocatedBudget > 0
          ? getBudgetAlertLevel(utilizationPct)
          : row.actualSpent > 0
          ? 'unbudgeted'
          : 'none',
    };
  });
}

/**
 * Aggregates actual and planned expenses per wedding function.
 */
export function calculateFunctionBreakdown(
  functionsList = [],
  expenses = [],
  futureExpenses = []
) {
  const map = new Map();

  const ensure = (name) => {
    const key = (name || 'Other').trim() || 'Other';
    if (!map.has(key)) {
      map.set(key, {
        fn: key,
        actualSpent: 0,
        plannedFuture: 0,
        paid: 0,
        pending: 0,
        expenseCount: 0,
        futureCount: 0,
      });
    }
    return map.get(key);
  };

  for (const fn of functionsList) {
    ensure(typeof fn === 'string' ? fn : fn?.name);
  }

  for (const exp of expenses) {
    const row = ensure(exp?.function);
    const amount = Math.max(0, Number(exp?.amount) || 0);
    const paid = getExpensePaidAmount(exp);
    row.actualSpent += amount;
    row.paid += paid;
    row.pending += Math.max(0, amount - paid);
    row.expenseCount += 1;
  }

  for (const future of getActiveFutureExpenses(futureExpenses)) {
    const row = ensure(future?.function);
    row.plannedFuture += Math.max(0, Number(future?.expectedAmount) || 0);
    row.futureCount += 1;
  }

  return Array.from(map.values()).map((row) => ({
    ...row,
    actualSpent: roundMoney(row.actualSpent),
    plannedFuture: roundMoney(row.plannedFuture),
    totalProjected: roundMoney(row.actualSpent + row.plannedFuture),
    paid: roundMoney(row.paid),
    pending: roundMoney(row.pending),
  }));
}

/**
 * Builds combined upcoming payments list (pending balances on actual expenses + active future expenses).
 */
export function getUpcomingPayments(expenses = [], futureExpenses = []) {
  const pendingExpenses = expenses
    .map((exp) => ({
      id: `exp-${exp.id}`,
      rawId: exp.id,
      kind: 'pending_balance',
      title: exp.title,
      vendorName: exp.vendorName || '',
      category: exp.category,
      fn: exp.function,
      dueDate: exp.nextPaymentDate || exp.date || '',
      amount: getExpenseRemainingAmount(exp),
      totalAmount: Number(exp.amount) || 0,
      paidAmount: getExpensePaidAmount(exp),
      status: exp.paymentStatus,
    }))
    .filter((item) => item.amount > 0.005);

  const planned = getActiveFutureExpenses(futureExpenses).map((item) => ({
    id: `fut-${item.id}`,
    rawId: item.id,
    kind: 'future_expense',
    title: item.title,
    vendorName: item.vendorName || '',
    category: item.category,
    fn: item.function,
    dueDate: item.expectedDate || '',
    amount: Math.max(0, Number(item.expectedAmount) || 0),
    priority: item.priority || 'Medium',
    status: 'Planned',
  }));

  return [...pendingExpenses, ...planned].sort((a, b) => {
    if (!a.dueDate && !b.dueDate) return b.amount - a.amount;
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return a.dueDate.localeCompare(b.dueDate);
  });
}

/**
 * Finds the highest spending category.
 */
export function getHighestExpenseCategory(categoryBreakdown = []) {
  const withSpend = categoryBreakdown.filter((c) => c.actualSpent > 0);
  if (withSpend.length === 0) return null;
  return withSpend.reduce((max, curr) =>
    curr.actualSpent > max.actualSpent ? curr : max
  );
}
