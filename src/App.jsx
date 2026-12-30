import { useState, useEffect, useMemo, useCallback } from 'react';
import { AlertCircle } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { LoadingScreen } from './components/LoadingScreen';
import { AccessGate } from './components/AccessGate';
import { ExpenseForm } from './components/ExpenseForm';
import { FutureExpenseForm } from './components/FutureExpenseForm';
import { ConvertExpenseModal } from './components/ConvertExpenseModal';
import { PaymentModal } from './components/PaymentModal';
import { WeddingDetailsModal } from './components/WeddingDetailsModal';
import { ShareLinkModal } from './components/ShareLinkModal';
import { ConfirmDialog } from './components/ConfirmDialog';

import { Dashboard } from './pages/Dashboard';
import { Expenses } from './pages/Expenses';
import { FutureExpenses } from './pages/FutureExpenses';
import { Budget } from './pages/Budget';
import { Payments } from './pages/Payments';
import { Functions } from './pages/Functions';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';

import { isFirebaseConfigured, db } from './firebase/config';
import { useWeddingDetails } from './hooks/useWeddingDetails';
import { useExpenses } from './hooks/useExpenses';
import { useFutureExpenses } from './hooks/useFutureExpenses';
import { usePayments } from './hooks/usePayments';
import { useToast } from './hooks/useToast';

import {
  initializeWorkspaceIfNeeded,
  updateWeddingDetails,
  addCategory,
  deleteCategory,
  addWeddingFunction,
  deleteWeddingFunction,
  resetWorkspaceData,
} from './services/weddingService';
import {
  addExpense,
  updateExpense,
  deleteExpense,
} from './services/expenseService';
import {
  addFutureExpense,
  updateFutureExpense,
  deleteFutureExpense,
  convertFutureToActual,
} from './services/futureExpenseService';
import {
  recordInstallmentPayment,
  deleteInstallmentPayment,
  markExpenseFullyPaid,
} from './services/paymentService';

import {
  calculateSummary,
  calculateCategoryBreakdown,
  calculateFunctionBreakdown,
  getUpcomingPayments,
} from './utils/calculations';
import { exportExpensesToCsv } from './utils/export';
import {
  readTokenFromUrl,
  writeTokenToUrl,
  getSavedToken,
  generateAccessToken,
  deriveWorkspaceKey,
  extractTokenFromInput,
} from './utils/accessToken';

export default function App() {
  const { showToast } = useToast();
  const isFirebaseLive = Boolean(isFirebaseConfigured && db);

  const [accessToken, setAccessToken] = useState(() => readTokenFromUrl());
  const [savedToken, setSavedToken] = useState(() => getSavedToken());
  const [workspaceKey, setWorkspaceKey] = useState('');
  const [keyLoading, setKeyLoading] = useState(true);

  const [activePage, setActivePage] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modal states
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [expenseDefaultFn, setExpenseDefaultFn] = useState('');

  const [futureModalOpen, setFutureModalOpen] = useState(false);
  const [editingFuture, setEditingFuture] = useState(null);

  const [convertingFuture, setConvertingFuture] = useState(null);
  const [paymentExpense, setPaymentExpense] = useState(null);

  const [editWeddingOpen, setEditWeddingOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [confirmState, setConfirmState] = useState({
    open: false,
    title: '',
    message: '',
    confirmLabel: 'Delete',
    onConfirm: null,
  });
  const [confirmLoading, setConfirmLoading] = useState(false);

  // Derive SHA-256 workspaceKey whenever accessToken changes
  useEffect(() => {
    let active = true;
    async function derive() {
      if (!accessToken) {
        setWorkspaceKey('');
        setKeyLoading(false);
        return;
      }
      setKeyLoading(true);
      try {
        const key = await deriveWorkspaceKey(accessToken);
        if (!active) return;
        writeTokenToUrl(accessToken);
        setSavedToken(accessToken);
        setWorkspaceKey(key);
      } catch (err) {
        console.error('Token derivation failed:', err);
        if (active) setAccessToken(null);
      } finally {
        if (active) setKeyLoading(false);
      }
    }
    derive();
    return () => {
      active = false;
    };
  }, [accessToken]);

  // Listen to browser hash changes (e.g., family member opens another link in same tab)
  useEffect(() => {
    const onHashChange = () => {
      const token = readTokenFromUrl();
      if (token) setAccessToken(token);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Real-time data hooks
  const {
    weddingDetails,
    categories,
    categoryNames,
    functions,
    functionNames,
    loading: detailsLoading,
    error: detailsError,
  } = useWeddingDetails(workspaceKey);
  const {
    expenses,
    loading: expensesLoading,
    error: expensesError,
  } = useExpenses(workspaceKey);
  const {
    futureExpenses,
    loading: futureLoading,
    error: futureError,
  } = useFutureExpenses(workspaceKey);
  const { payments, loading: paymentsLoading } = usePayments(workspaceKey);

  // All live calculations derived dynamically — zero hardcoded totals
  const summary = useMemo(
    () => calculateSummary(weddingDetails, expenses, futureExpenses),
    [weddingDetails, expenses, futureExpenses]
  );

  const categoryBreakdown = useMemo(
    () =>
      calculateCategoryBreakdown(
        categoryNames,
        expenses,
        futureExpenses,
        weddingDetails?.categoryBudgets || {}
      ),
    [categoryNames, expenses, futureExpenses, weddingDetails?.categoryBudgets]
  );

  const functionBreakdown = useMemo(
    () => calculateFunctionBreakdown(functionNames, expenses, futureExpenses),
    [functionNames, expenses, futureExpenses]
  );

  const upcomingPayments = useMemo(
    () => getUpcomingPayments(expenses, futureExpenses),
    [expenses, futureExpenses]
  );

  // Access Gate handlers
  const handleCreateNewWorkspace = useCallback(
    async (initialDetails = {}) => {
      try {
        const token = generateAccessToken();
        const key = await deriveWorkspaceKey(token);
        await initializeWorkspaceIfNeeded(key, initialDetails);
        writeTokenToUrl(token);
        setSavedToken(token);
        setAccessToken(token);
        setActivePage('dashboard');
        showToast(
          'Your private family wedding ledger is ready! Use "Share Link" to invite family.',
          'success',
          5000
        );
      } catch (err) {
        showToast(err?.message || 'Could not create wedding tracker.', 'error');
      }
    },
    [showToast]
  );

  const handleJoinWithToken = useCallback(
    (token) => {
      setAccessToken(token);
      setActivePage('dashboard');
      showToast('Opened shared family wedding ledger.', 'success');
    },
    [showToast]
  );

  const handleSwitchWorkspace = useCallback(
    (input) => {
      const token = extractTokenFromInput(input);
      if (!token) return false;
      setAccessToken(token);
      setActivePage('dashboard');
      showToast('Switched to shared family wedding ledger.', 'success');
      return true;
    },
    [showToast]
  );

  // CRUD handlers
  const handleSaveWeddingDetails = async (updates) => {
    await updateWeddingDetails(workspaceKey, updates);
    showToast('Wedding details updated successfully.');
  };

  const handleSaveBudgetSettings = async (updates) => {
    try {
      await updateWeddingDetails(workspaceKey, updates);
      showToast('Budgets saved and synced.');
    } catch (err) {
      showToast(err?.message || 'Could not save budgets.', 'error');
    }
  };

  const handleSubmitExpense = async (data) => {
    if (editingExpense) {
      await updateExpense(workspaceKey, editingExpense.id, data);
      showToast('Expense updated successfully.');
    } else {
      await addExpense(workspaceKey, data);
      showToast('Expense added to wedding ledger.');
    }
    setEditingExpense(null);
  };

  const handleDeleteExpenseRequest = (expense) => {
    setConfirmState({
      open: true,
      title: 'Delete Expense?',
      message: `Are you sure you want to delete "${expense.title}"? All linked installment records for this expense will also be removed and dashboard totals will recalculate.`,
      confirmLabel: 'Delete Expense',
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          await deleteExpense(workspaceKey, expense.id);
          showToast('Expense deleted.');
          setConfirmState((s) => ({ ...s, open: false }));
        } catch (err) {
          showToast(err?.message || 'Failed to delete expense.', 'error');
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  };

  const handleSubmitFutureExpense = async (data) => {
    if (editingFuture) {
      await updateFutureExpense(workspaceKey, editingFuture.id, data);
      showToast('Planned expense updated.');
    } else {
      await addFutureExpense(workspaceKey, data);
      showToast('Planned future expense added.');
    }
    setEditingFuture(null);
  };

  const handleDeleteFutureRequest = (item) => {
    setConfirmState({
      open: true,
      title: 'Delete Planned Expense?',
      message: `Remove "${item.title}" from your planned future expenses?`,
      confirmLabel: 'Delete',
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          await deleteFutureExpense(workspaceKey, item.id);
          showToast('Planned expense removed.');
          setConfirmState((s) => ({ ...s, open: false }));
        } catch (err) {
          showToast(err?.message || 'Could not delete planned expense.', 'error');
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  };

  const handleConvertFuture = async (futureId, conversionData) => {
    await convertFutureToActual(workspaceKey, futureId, conversionData);
    showToast(
      'Converted to actual expense! Future totals and budget updated automatically.'
    );
  };

  const handleRecordPayment = async (expenseId, paymentData) => {
    await recordInstallmentPayment(workspaceKey, expenseId, paymentData);
    showToast('Installment payment recorded.');
  };

  const handleMarkPaid = async (expense) => {
    try {
      await markExpenseFullyPaid(workspaceKey, expense);
      showToast(`"${expense.title}" marked as fully paid.`);
    } catch (err) {
      showToast(err?.message || 'Could not update payment status.', 'error');
    }
  };

  const handleDeleteInstallmentRequest = (payment) => {
    setConfirmState({
      open: true,
      title: 'Remove Payment Record?',
      message: `Remove this installment payment of ${payment.amount}? The parent expense's remaining balance will increase accordingly.`,
      confirmLabel: 'Remove Payment',
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          await deleteInstallmentPayment(workspaceKey, payment.id);
          showToast('Installment record removed.');
          setConfirmState((s) => ({ ...s, open: false }));
        } catch (err) {
          showToast(err?.message || 'Could not remove payment.', 'error');
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  };

  const handleAddCategory = async (name) => {
    await addCategory(workspaceKey, name, categoryNames);
    showToast(`Category "${name}" added.`);
  };

  const handleDeleteCategoryRequest = (cat) => {
    setConfirmState({
      open: true,
      title: 'Remove Category?',
      message: `Remove "${cat.name}" from the category list? Existing expenses using this name will remain intact.`,
      confirmLabel: 'Remove',
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          await deleteCategory(workspaceKey, cat.id);
          showToast(`Category "${cat.name}" removed.`);
          setConfirmState((s) => ({ ...s, open: false }));
        } catch (err) {
          showToast(err?.message || 'Could not remove category.', 'error');
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  };

  const handleAddFunction = async (name) => {
    await addWeddingFunction(workspaceKey, name, functionNames);
    showToast(`Function "${name}" added.`);
  };

  const handleDeleteFunctionRequest = (fn) => {
    setConfirmState({
      open: true,
      title: 'Remove Wedding Function?',
      message: `Remove "${fn.name}" from the function list? Existing expenses assigned to it will remain intact.`,
      confirmLabel: 'Remove',
      onConfirm: async () => {
        setConfirmLoading(true);
        try {
          await deleteWeddingFunction(workspaceKey, fn.id);
          showToast(`Function "${fn.name}" removed.`);
          setConfirmState((s) => ({ ...s, open: false }));
        } catch (err) {
          showToast(err?.message || 'Could not remove function.', 'error');
        } finally {
          setConfirmLoading(false);
        }
      },
    });
  };

  const handleResetWorkspace = async () => {
    try {
      await resetWorkspaceData(workspaceKey);
      showToast('All expense and budget data has been reset.', 'info');
    } catch (err) {
      showToast(err?.message || 'Reset failed.', 'error');
    }
  };

  const handleExportCsv = () => {
    exportExpensesToCsv({
      weddingDetails,
      expenses,
      futureExpenses,
      includeSummary: true,
    });
    showToast('Excel-compatible CSV report downloaded.');
  };

  const openAddExpense = (defaultFn = '') => {
    setEditingExpense(null);
    setExpenseDefaultFn(defaultFn);
    setExpenseModalOpen(true);
  };

  const openEditExpense = (expense) => {
    setEditingExpense(expense);
    setExpenseDefaultFn('');
    setExpenseModalOpen(true);
  };

  const openAddFuture = () => {
    setEditingFuture(null);
    setFutureModalOpen(true);
  };

  const openEditFuture = (item) => {
    setEditingFuture(item);
    setFutureModalOpen(true);
  };

  // Initial key derivation loading
  if (keyLoading) {
    return <LoadingScreen message="Securing your family wedding ledger..." />;
  }

  // No active shared token yet -> show elegant family link gate
  if (!accessToken || !workspaceKey) {
    return (
      <AccessGate
        onCreateNew={handleCreateNewWorkspace}
        onJoinWithToken={handleJoinWithToken}
        savedToken={savedToken}
        onResumeSaved={handleJoinWithToken}
      />
    );
  }

  // Initial data loading
  if (detailsLoading || expensesLoading || futureLoading || paymentsLoading) {
    return <LoadingScreen message="Loading wedding expenses and budgets..." />;
  }

  const syncError = detailsError || expensesError || futureError;

  return (
    <div className="min-h-screen bg-ivory text-ink flex">
      <Sidebar
        activePage={activePage}
        onNavigate={(page) => {
          setActivePage(page);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        isFirebaseLive={isFirebaseLive}
        weddingName={weddingDetails?.weddingName}
      />

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <Header
          activePage={activePage}
          weddingDetails={weddingDetails}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenShare={() => setShareOpen(true)}
          onOpenEditWedding={() => setEditWeddingOpen(true)}
          onQuickAddExpense={() => openAddExpense('')}
        />

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {syncError && (
            <div className="no-print mb-5 rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 flex items-start gap-3 text-sm text-rose-800">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <p>{syncError}</p>
            </div>
          )}

          {activePage === 'dashboard' && (
            <Dashboard
              weddingDetails={weddingDetails}
              summary={summary}
              categoryBreakdown={categoryBreakdown}
              expenses={expenses}
              upcomingPayments={upcomingPayments}
              onNavigate={setActivePage}
              onOpenEditWedding={() => setEditWeddingOpen(true)}
              onOpenAddExpense={() => openAddExpense('')}
              onOpenAddFuture={openAddFuture}
              onEditExpense={openEditExpense}
              onDeleteExpense={handleDeleteExpenseRequest}
              onRecordPayment={setPaymentExpense}
              onMarkPaid={handleMarkPaid}
            />
          )}

          {activePage === 'expenses' && (
            <Expenses
              expenses={expenses}
              categories={categoryNames}
              functions={functionNames}
              currency={weddingDetails?.currency || 'INR'}
              onOpenAdd={() => openAddExpense('')}
              onEdit={openEditExpense}
              onDelete={handleDeleteExpenseRequest}
              onRecordPayment={setPaymentExpense}
              onMarkPaid={handleMarkPaid}
              onExportCsv={handleExportCsv}
            />
          )}

          {activePage === 'future' && (
            <FutureExpenses
              futureExpenses={futureExpenses}
              categories={categoryNames}
              currency={weddingDetails?.currency || 'INR'}
              onOpenAdd={openAddFuture}
              onEdit={openEditFuture}
              onDelete={handleDeleteFutureRequest}
              onConvert={setConvertingFuture}
            />
          )}

          {activePage === 'budget' && (
            <Budget
              weddingDetails={weddingDetails}
              summary={summary}
              categoryBreakdown={categoryBreakdown}
              onSaveBudgetSettings={handleSaveBudgetSettings}
            />
          )}

          {activePage === 'payments' && (
            <Payments
              expenses={expenses}
              payments={payments}
              summary={summary}
              currency={weddingDetails?.currency || 'INR'}
              onRecordPayment={setPaymentExpense}
              onMarkPaid={handleMarkPaid}
              onDeleteInstallment={handleDeleteInstallmentRequest}
              onOpenAddExpense={() => openAddExpense('')}
            />
          )}

          {activePage === 'functions' && (
            <Functions
              functionBreakdown={functionBreakdown}
              expenses={expenses}
              currency={weddingDetails?.currency || 'INR'}
              onAddFunction={handleAddFunction}
              onOpenAddExpenseForFunction={(fn) => openAddExpense(fn)}
              onEditExpense={openEditExpense}
              onDeleteExpense={handleDeleteExpenseRequest}
              onRecordPayment={setPaymentExpense}
              onMarkPaid={handleMarkPaid}
            />
          )}

          {activePage === 'reports' && (
            <Reports
              weddingDetails={weddingDetails}
              summary={summary}
              categoryBreakdown={categoryBreakdown}
              functionBreakdown={functionBreakdown}
              expenses={expenses}
              onExportCsv={handleExportCsv}
            />
          )}

          {activePage === 'settings' && (
            <Settings
              weddingDetails={weddingDetails}
              categories={categories}
              functions={functions}
              isFirebaseLive={isFirebaseLive}
              onSaveDetails={handleSaveWeddingDetails}
              onAddCategory={handleAddCategory}
              onDeleteCategory={handleDeleteCategoryRequest}
              onAddFunction={handleAddFunction}
              onDeleteFunction={handleDeleteFunctionRequest}
              onOpenShare={() => setShareOpen(true)}
              onResetWorkspace={handleResetWorkspace}
            />
          )}
        </main>
      </div>

      {/* Shared Modals */}
      <ExpenseForm
        open={expenseModalOpen}
        onClose={() => {
          setExpenseModalOpen(false);
          setEditingExpense(null);
        }}
        onSubmit={handleSubmitExpense}
        initialExpense={editingExpense}
        categories={categoryNames}
        functions={functionNames}
        currency={weddingDetails?.currency || 'INR'}
        onAddCategory={handleAddCategory}
        onAddFunction={handleAddFunction}
        defaultFunction={expenseDefaultFn}
      />

      <FutureExpenseForm
        open={futureModalOpen}
        onClose={() => {
          setFutureModalOpen(false);
          setEditingFuture(null);
        }}
        onSubmit={handleSubmitFutureExpense}
        initialItem={editingFuture}
        categories={categoryNames}
        functions={functionNames}
        currency={weddingDetails?.currency || 'INR'}
        onAddCategory={handleAddCategory}
      />

      <ConvertExpenseModal
        open={Boolean(convertingFuture)}
        onClose={() => setConvertingFuture(null)}
        futureItem={convertingFuture}
        currency={weddingDetails?.currency || 'INR'}
        onConvert={handleConvertFuture}
      />

      <PaymentModal
        open={Boolean(paymentExpense)}
        onClose={() => setPaymentExpense(null)}
        expense={paymentExpense}
        currency={weddingDetails?.currency || 'INR'}
        onSubmit={handleRecordPayment}
      />

      <WeddingDetailsModal
        open={editWeddingOpen}
        onClose={() => setEditWeddingOpen(false)}
        weddingDetails={weddingDetails}
        onSave={handleSaveWeddingDetails}
      />

      <ShareLinkModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        accessToken={accessToken}
        weddingName={weddingDetails?.weddingName}
        onCreateNewWorkspace={() => handleCreateNewWorkspace({})}
        onSwitchWorkspace={handleSwitchWorkspace}
        isFirebaseLive={isFirebaseLive}
      />

      <ConfirmDialog
        open={confirmState.open}
        onClose={() => setConfirmState((s) => ({ ...s, open: false }))}
        onConfirm={confirmState.onConfirm}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        loading={confirmLoading}
      />
    </div>
  );
}
