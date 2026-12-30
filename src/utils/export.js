import { getExpensePaidAmount, getExpenseRemainingAmount } from './calculations';
import { formatDate } from './date';

function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Exports actual expenses (plus optional summary header) to an Excel-compatible UTF-8 BOM CSV file.
 */
export function exportExpensesToCsv({
  weddingDetails,
  expenses = [],
  futureExpenses = [],
  includeSummary = true,
}) {
  const rows = [];

  if (includeSummary) {
    const totalActual = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const totalPaid = expenses.reduce((s, e) => s + getExpensePaidAmount(e), 0);
    const totalPending = Math.max(0, totalActual - totalPaid);
    const activeFuture = futureExpenses
      .filter((f) => f.status !== 'Converted')
      .reduce((s, f) => s + (Number(f.expectedAmount) || 0), 0);

    rows.push(['Wedding Name', weddingDetails?.weddingName || 'Family Wedding']);
    rows.push(['Wedding Date', weddingDetails?.weddingDate || 'Not set']);
    rows.push(['Currency', weddingDetails?.currency || 'INR']);
    rows.push(['Total Budget', Number(weddingDetails?.totalBudget) || 0]);
    rows.push(['Total Actual Expenses', totalActual]);
    rows.push(['Total Paid', totalPaid]);
    rows.push(['Total Pending Balance', totalPending]);
    rows.push(['Active Future Expenses', activeFuture]);
    rows.push([]);
  }

  rows.push([
    'Title',
    'Category',
    'Wedding Function',
    'Date',
    'Vendor Name',
    'Paid By',
    'Total Amount',
    'Amount Paid',
    'Remaining Balance',
    'Payment Status',
    'Payment Method',
    'Next Payment Date',
    'Notes',
  ]);

  for (const exp of expenses) {
    rows.push([
      exp.title,
      exp.category,
      exp.function,
      formatDate(exp.date, ''),
      exp.vendorName || '',
      exp.paidBy || '',
      Number(exp.amount) || 0,
      getExpensePaidAmount(exp),
      getExpenseRemainingAmount(exp),
      exp.paymentStatus,
      exp.paymentMethod || '',
      formatDate(exp.nextPaymentDate, ''),
      exp.notes || '',
    ]);
  }

  const activePlanned = futureExpenses.filter((f) => f.status !== 'Converted');
  if (activePlanned.length > 0) {
    rows.push([]);
    rows.push(['PLANNED FUTURE EXPENSES']);
    rows.push([
      'Title',
      'Category',
      'Wedding Function',
      'Expected Date',
      'Vendor Name',
      'Priority',
      'Expected Amount',
      'Status',
      'Notes',
    ]);
    for (const item of activePlanned) {
      rows.push([
        item.title,
        item.category,
        item.function,
        formatDate(item.expectedDate, ''),
        item.vendorName || '',
        item.priority || 'Medium',
        Number(item.expectedAmount) || 0,
        item.status || 'Planned',
        item.notes || '',
      ]);
    }
  }

  // Prefix UTF-8 BOM so Excel opens ₹ and Indian names cleanly
  const csvContent =
    '\uFEFF' + rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const safeName = (weddingDetails?.weddingName || 'wedding-expenses')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName || 'wedding'}-expense-report.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
