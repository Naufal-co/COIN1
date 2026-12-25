import { useEffect, useMemo, useState } from 'react';
import { HistoryView } from './components/HistoryView';
import { HomeView } from './components/HomeView';
import {
  BudgetModal,
  CategoriesModal,
  TransactionModal,
  WalletModal,
} from './components/Modals';
import { DesktopSidebar, MobileBottomNav } from './components/Navigation';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { UnifiedSnowLayer } from './components/UnifiedSnowLayer';
import { INITIAL_COINKU_STATE, MONTH_NAMES_ID } from './data/initialData';
import type { AppSettings, Category, CoinkuState, TabId, Transaction, Wallet } from './types';
import { getMonthKey, shiftMonth } from './utils/format';

const STORAGE_KEY = 'coinku_natal_v3_snow';

function loadInitialState(): CoinkuState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_COINKU_STATE;
    const parsed = JSON.parse(raw) as Partial<CoinkuState>;
    if (!parsed.wallets || !parsed.transactions || !parsed.categories || !parsed.settings) {
      return INITIAL_COINKU_STATE;
    }
    return {
      wallets: parsed.wallets,
      categories: parsed.categories,
      transactions: parsed.transactions,
      budgets: parsed.budgets ?? INITIAL_COINKU_STATE.budgets,
      settings: { ...INITIAL_COINKU_STATE.settings, ...parsed.settings },
    };
  } catch {
    return INITIAL_COINKU_STATE;
  }
}

export default function App() {
  const [state, setState] = useState<CoinkuState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<TabId>('beranda');
  const [viewMonth, setViewMonth] = useState<{ year: number; monthIndex: number }>({
    year: 2026,
    monthIndex: 11, // Desember 2026
  });

  // Modals
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [categoriesModalOpen, setCategoriesModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Sync theme class & accent attribute on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-accent', state.settings.accentVariant);
  }, [state.settings.themeMode, state.settings.accentVariant]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const handleToggleSnow = () => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, snowEnabled: !prev.settings.snowEnabled },
    }));
  };

  // Compute live wallet balances
  const walletBalances = useMemo(() => {
    const map: Record<string, number> = {};
    for (const w of state.wallets) {
      map[w.id] = w.initialBalance;
    }
    for (const tx of state.transactions) {
      if (tx.type === 'income') {
        map[tx.walletId] = (map[tx.walletId] ?? 0) + tx.amount;
      } else if (tx.type === 'expense') {
        map[tx.walletId] = (map[tx.walletId] ?? 0) - tx.amount;
      } else if (tx.type === 'transfer') {
        map[tx.walletId] = (map[tx.walletId] ?? 0) - tx.amount;
        if (tx.toWalletId) {
          map[tx.toWalletId] = (map[tx.toWalletId] ?? 0) + tx.amount;
        }
      }
    }
    return map;
  }, [state.wallets, state.transactions]);

  const totalBalance = useMemo(
    () => Object.values(walletBalances).reduce((sum, v) => sum + v, 0),
    [walletBalances]
  );

  // Selected month transactions
  const currentMonthKey = getMonthKey(viewMonth.year, viewMonth.monthIndex);
  const prevMonthInfo = shiftMonth(viewMonth.year, viewMonth.monthIndex, -1);
  const prevMonthKey = getMonthKey(prevMonthInfo.year, prevMonthInfo.monthIndex);

  const monthTransactions = useMemo(
    () => state.transactions.filter((t) => t.dateTime.startsWith(currentMonthKey)),
    [state.transactions, currentMonthKey]
  );

  const prevMonthExpense = useMemo(
    () =>
      state.transactions
        .filter((t) => t.dateTime.startsWith(prevMonthKey) && t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0),
    [state.transactions, prevMonthKey]
  );

  const monthIncome = useMemo(
    () => monthTransactions.filter((t) => t.type === 'income').reduce((sum, t) => sum + t.amount, 0),
    [monthTransactions]
  );

  const monthExpense = useMemo(
    () => monthTransactions.filter((t) => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0),
    [monthTransactions]
  );

  const totalBudget = useMemo(
    () => Object.values(state.budgets).reduce((sum, v) => sum + v, 0),
    [state.budgets]
  );

  const budgetedExpense = useMemo(() => {
    return monthTransactions
      .filter((t) => t.type === 'expense' && (state.budgets[t.categoryId] ?? 0) > 0)
      .reduce((sum, t) => sum + t.amount, 0);
  }, [monthTransactions, state.budgets]);

  // Handlers
  const updateSettings = (patch: Partial<AppSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  };

  const handleSaveTransaction = (tx: Omit<Transaction, 'id'>, existingId?: string) => {
    if (existingId) {
      setState((prev) => ({
        ...prev,
        transactions: prev.transactions.map((item) =>
          item.id === existingId ? { ...tx, id: existingId } : item
        ),
      }));
      showToast('Transaksi diperbarui');
    } else {
      const id = `tx-${Date.now()}`;
      setState((prev) => ({
        ...prev,
        transactions: [{ ...tx, id }, ...prev.transactions],
      }));
      showToast('Transaksi dicatat');
    }
    setTxModalOpen(false);
    setEditingTx(null);
  };

  const handleDeleteTransaction = (id: string) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id),
    }));
    setTxModalOpen(false);
    setEditingTx(null);
    showToast('Transaksi dihapus');
  };

  const handleSaveWallet = (
    data: { name: string; provider?: string; kind: Wallet['kind']; initialBalance: number },
    existingId?: string
  ) => {
    if (existingId) {
      setState((prev) => ({
        ...prev,
        wallets: prev.wallets.map((w) => (w.id === existingId ? { ...w, ...data } : w)),
      }));
      showToast('Dompet diperbarui');
    } else {
      const id = `wal-${Date.now()}`;
      setState((prev) => ({
        ...prev,
        wallets: [...prev.wallets, { id, ...data }],
      }));
      showToast('Dompet ditambahkan');
    }
    setWalletModalOpen(false);
    setEditingWallet(null);
  };

  const handleDeleteWallet = (id: string) => {
    setState((prev) => ({
      ...prev,
      wallets: prev.wallets.filter((w) => w.id !== id),
    }));
    setWalletModalOpen(false);
    setEditingWallet(null);
    showToast('Dompet dihapus');
  };

  const handleSaveBudgets = (nextBudgets: Record<string, number>) => {
    setState((prev) => ({
      ...prev,
      budgets: nextBudgets,
      categories: prev.categories.map((c) => ({
        ...c,
        budgeted: (nextBudgets[c.id] ?? 0) > 0,
      })),
    }));
    setBudgetModalOpen(false);
    showToast('Budget bulanan disimpan');
  };

  const handleAddCategory = (cat: Omit<Category, 'id'>) => {
    const id = `cat-${Date.now()}`;
    setState((prev) => ({
      ...prev,
      categories: [...prev.categories, { ...cat, id }],
    }));
    showToast('Kategori ditambahkan');
  };

  const handleDeleteCategory = (id: string) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== id),
    }));
    showToast('Kategori dihapus');
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `coinku-natal-backup-${currentMonthKey}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Cadangan JSON diunduh');
  };

  const handleResetData = () => {
    setState(INITIAL_COINKU_STATE);
    setViewMonth({ year: 2026, monthIndex: 11 });
    showToast('Data dikembalikan ke awal');
  };

  return (
    <div
      className="min-h-screen flex relative winter-ambient-bg"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      {/* Desktop Left Sidebar */}
      <DesktopSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenAdd={() => {
          setEditingTx(null);
          setTxModalOpen(true);
        }}
        themeMode={state.settings.themeMode}
        onToggleTheme={() =>
          updateSettings({ themeMode: state.settings.themeMode === 'dark' ? 'light' : 'dark' })
        }
        snowEnabled={state.settings.snowEnabled}
        onToggleSnow={handleToggleSnow}
        userName={state.settings.userName}
        userEmail={state.settings.userEmail}
      />

      {/* Main Content Canvas */}
      <main className="relative z-20 flex-1 min-w-0 px-4 pt-5 pb-28 sm:px-6 lg:px-10 lg:py-8">
        {/* Document-locked snow physics canvas: scrolls in zero-lag GPU lockstep with cards */}
        <UnifiedSnowLayer
          snowEnabled={state.settings.snowEnabled}
          isDark={state.settings.themeMode === 'dark'}
          accent={state.settings.accentVariant}
          activeTab={activeTab}
        />
        <div className="relative z-10 max-w-6xl mx-auto">
          {activeTab === 'beranda' && (
            <HomeView
              userName={state.settings.userName}
              wallets={state.wallets}
              walletBalances={walletBalances}
              totalBalance={totalBalance}
              categories={state.categories}
              monthTransactions={monthTransactions}
              monthIncome={monthIncome}
              monthExpense={monthExpense}
              budgetedExpense={budgetedExpense}
              totalBudget={totalBudget}
              currentYear={viewMonth.year}
              currentMonthIndex={viewMonth.monthIndex}
              hideBalances={state.settings.hideBalances}
              themeMode={state.settings.themeMode}
              snowEnabled={state.settings.snowEnabled}
              lightsOn={state.settings.lightsOn}
              onToggleHide={() => updateSettings({ hideBalances: !state.settings.hideBalances })}
              onToggleTheme={() =>
                updateSettings({ themeMode: state.settings.themeMode === 'dark' ? 'light' : 'dark' })
              }
              onToggleSnow={handleToggleSnow}
              onOpenAllHistory={() => setActiveTab('riwayat')}
              onOpenReports={() => setActiveTab('laporan')}
              onOpenAdd={() => {
                setEditingTx(null);
                setTxModalOpen(true);
              }}
              onSelectTransaction={(tx) => {
                setEditingTx(tx);
                setTxModalOpen(true);
              }}
              onEditWallet={(w) => {
                setEditingWallet(w);
                setWalletModalOpen(true);
              }}
            />
          )}

          {activeTab === 'riwayat' && (
            <HistoryView
              transactions={monthTransactions}
              categories={state.categories}
              wallets={state.wallets}
              currentYear={viewMonth.year}
              currentMonthIndex={viewMonth.monthIndex}
              hideBalances={state.settings.hideBalances}
              onShiftMonth={(delta) =>
                setViewMonth((prev) => shiftMonth(prev.year, prev.monthIndex, delta))
              }
              onSelectTransaction={(tx) => {
                setEditingTx(tx);
                setTxModalOpen(true);
              }}
            />
          )}

          {activeTab === 'laporan' && (
            <ReportsView
              monthTransactions={monthTransactions}
              prevMonthExpense={prevMonthExpense}
              prevMonthLabel={MONTH_NAMES_ID[prevMonthInfo.monthIndex]}
              categories={state.categories}
              budgets={state.budgets}
              currentYear={viewMonth.year}
              currentMonthIndex={viewMonth.monthIndex}
              hideBalances={state.settings.hideBalances}
              onShiftMonth={(delta) =>
                setViewMonth((prev) => shiftMonth(prev.year, prev.monthIndex, delta))
              }
              onOpenBudgetEditor={() => setBudgetModalOpen(true)}
            />
          )}

          {activeTab === 'atur' && (
            <SettingsView
              settings={state.settings}
              wallets={state.wallets}
              walletBalances={walletBalances}
              categories={state.categories}
              onUpdateSettings={updateSettings}
              onAddWallet={() => {
                setEditingWallet(null);
                setWalletModalOpen(true);
              }}
              onEditWallet={(w) => {
                setEditingWallet(w);
                setWalletModalOpen(true);
              }}
              onOpenCategories={() => setCategoriesModalOpen(true)}
              onOpenBudgetEditor={() => setBudgetModalOpen(true)}
              onExportBackup={handleExportBackup}
              onResetData={handleResetData}
            />
          )}
        </div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenAdd={() => {
          setEditingTx(null);
          setTxModalOpen(true);
        }}
      />

      {/* Modals / Bottom Sheets */}
      {txModalOpen && (
        <TransactionModal
          initialTx={editingTx}
          wallets={state.wallets}
          categories={state.categories}
          onClose={() => {
            setTxModalOpen(false);
            setEditingTx(null);
          }}
          onSave={handleSaveTransaction}
          onDelete={handleDeleteTransaction}
        />
      )}

      {walletModalOpen && (
        <WalletModal
          initialWallet={editingWallet}
          currentBalance={editingWallet ? walletBalances[editingWallet.id] : undefined}
          canDelete={state.wallets.length > 1}
          onClose={() => {
            setWalletModalOpen(false);
            setEditingWallet(null);
          }}
          onSave={handleSaveWallet}
          onDelete={handleDeleteWallet}
        />
      )}

      {budgetModalOpen && (
        <BudgetModal
          categories={state.categories}
          budgets={state.budgets}
          onClose={() => setBudgetModalOpen(false)}
          onSave={handleSaveBudgets}
        />
      )}

      {categoriesModalOpen && (
        <CategoriesModal
          categories={state.categories}
          onClose={() => setCategoriesModalOpen(false)}
          onAddCategory={handleAddCategory}
          onDeleteCategory={handleDeleteCategory}
        />
      )}

      {/* Subtle Toast */}
      {toast && (
        <div
          className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl border text-xs font-semibold shadow-lg whitespace-nowrap"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--accent-secondary)',
            color: 'var(--text-primary)',
          }}
          role="status"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
