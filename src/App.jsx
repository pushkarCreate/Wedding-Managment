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
  inspectLocalBackup,
  migrateDataToFirestore,
  mergeBackupIntoLocalStore,
  exportFullBackupJson,
  parseBackupJson,
} from './services/migrationService';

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
  const [dismissMigrationBanner, setDismissMigrationBanner] = useState(false);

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

  // Recoverable localStorage backup (checked strictly without modifying or deleting it)
  const localBackupInfo = useMemo(() => {
    if (!isFirebaseLive || !workspaceKey) return null;
    return inspectLocalBackup(workspaceKey);
  }, [isFirebaseLive, workspaceKey]);

  const handleExportBackupJson = () => {
    exportFullBackupJson({
      accessToken,
      workspaceKey,
      weddingDetails,
      expenses,
      futureExpenses,
      categories,
      functions,
      payments,
    });
    showToast('Full JSON backup downloaded (includes your secret key and all records).');
  };

  const formatMigrationSummary = (report) => {
    const added =
      report.expensesAdded + report.futureAdded + report.paymentsAdded;
    const skipped =
      report.expensesSkipped + report.futureSkipped + report.paymentsSkipped;
    return `Migration complete: added ${report.expensesAdded} expenses, ${report.futureAdded} planned items, ${report.paymentsAdded} payments (${skipped} existing record${
      skipped === 1 ? '' : 's'
    } safely skipped to prevent duplicates).${
      added === 0 ? ' Everything was already synced.' : ''
    } Original local backup was kept intact.`;
  };

  const handleMigrateLocalToFirestore = async () => {
    const backup = inspectLocalBackup(workspaceKey);
    if (!backup) {
      throw new Error('No local browser data was found for this tracker.');
    }
    const report = await migrateDataToFirestore(workspaceKey, backup.store);
    const message = formatMigrationSummary(report);
    setDismissMigrationBanner(true);
    showToast('Local wedding data safely migrated to Firestore!', 'success', 5500);
    return message;
  };

  const handleImportBackupJson = async (rawText) => {
    const parsed = parseBackupJson(rawText);
    const targetToken =
      parsed.accessToken && extractTokenFromInput(parsed.accessToken)
        ? extractTokenFromInput(parsed.accessToken)
        : accessToken;
    const targetKey = targetToken
      ? await deriveWorkspaceKey(targetToken)
      : workspaceKey;

    if (!targetKey) {
      throw new Error('Could not determine wedding tracker key from backup file.');
    }

    let report;
    if (isFirebaseLive) {
      report = await migrateDataToFirestore(targetKey, parsed.data);
    } else {
      report = mergeBackupIntoLocalStore(targetKey, parsed.data);
    }

    if (targetToken && targetToken !== accessToken) {
      writeTokenToUrl(targetToken);
      setSavedToken(targetToken);
      setAccessToken(targetToken);
    }

    const message = formatMigrationSummary(report);
    showToast('Backup restored without overwriting or duplicating records!', 'success', 5500);
    return message;
  };

  const handleRestoreFromGate = async (rawText, options = {}) => {
    const parsed = parseBackupJson(rawText);
    const rawCandidate =
      (parsed.accessToken && extractTokenFromInput(parsed.accessToken)) ||
      (options.fallbackToken && extractTokenFromInput(options.fallbackToken));

    if (!rawCandidate) {
      throw new Error(
        'Backup file is missing your original secret key. Please paste your original wedding link/key so we preserve your tracker instead of creating a new empty one.'
      );
    }

    const key = await deriveWorkspaceKey(rawCandidate);
    if (
      parsed.workspaceKey &&
      /^[a-f0-9]{64}$/.test(parsed.workspaceKey) &&
      parsed.workspaceKey !== key
    ) {
      throw new Error(
        'Secret key does not match the workspace key recorded in this backup file.'
      );
    }

    if (isFirebaseLive) {
      await migrateDataToFirestore(key, parsed.data);
    } else {
      mergeBackupIntoLocalStore(key, parsed.data);
    }

    writeTokenToUrl(rawCandidate);
    setSavedToken(rawCandidate);
    setAccessToken(rawCandidate);
    setActivePage('dashboard');
    showToast(
      isFirebaseLive
        ? 'Backup restored to Firebase Firestore! Your original tracker key and expenses are preserved.'
        : 'Backup restored! Your original tracker key and expenses are loaded.',
      'success',
      5500
    );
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
        onRestoreBackup={handleRestoreFromGate}
        savedToken={savedToken}
        onResumeSaved={handleJoinWithToken}
        isFirebaseLive={isFirebaseLive}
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

          {isFirebaseLive && localBackupInfo && !dismissMigrationBanner && (
            <div className="no-print mb-5 rounded-2xl bg-cream border border-gold px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-maroon-dark shadow-xs">
              <p>
                <strong>Local backup detected:</strong> Found{' '}
                {localBackupInfo.counts.expenses} expenses and{' '}
                {localBackupInfo.counts.futureExpenses} planned items saved in this browser.
                Move them safely to Firestore without deleting your local copy.
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setActivePage('settings')}
                  className="px-3.5 py-1.5 rounded-lg bg-maroon text-cream text-xs font-medium hover:bg-maroon-dark transition-colors"
                >
                  Review & Migrate
                </button>
                <button
                  type="button"
                  onClick={() => setDismissMigrationBanner(true)}
                  className="px-2.5 py-1.5 rounded-lg text-xs text-ink-muted hover:text-ink"
                >
                  Dismiss
                </button>
              </div>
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
              localBackupInfo={localBackupInfo}
              onMigrateLocalToFirestore={handleMigrateLocalToFirestore}
              onExportBackupJson={handleExportBackupJson}
              onImportBackupJson={handleImportBackupJson}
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
