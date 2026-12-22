import { useCallback, useEffect, useRef, useState } from 'react';
import { Gauge, Plus, TrendingUp } from 'lucide-react';
import { seedDatabase } from '@/core/db/seed';
import type { AppTab, SubView } from '@/core/types/common';
import type { CreateTransactionInput, TransactionWithDetails } from '@/core/types/transaction';
import { BudgetFormModal } from '@/features/budgets/components/BudgetFormModal';
import { BudgetProgressCard } from '@/features/budgets/components/BudgetProgressCard';
import { useBudgets } from '@/features/budgets/hooks/useBudgets';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { useDashboard } from '@/features/dashboard/hooks/useDashboard';
import { DebtsPage } from '@/features/debts/DebtsPage';
import { GoalsPage } from '@/features/goals/GoalsPage';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { LockScreen } from '@/features/security/LockScreen';
import { isLockEnabled } from '@/features/security/services/pinLock';
import { QuickAddModal } from '@/features/transactions/components/QuickAddModal';
import { HistoryPage } from '@/features/transactions/HistoryPage';
import { useTransactions } from '@/features/transactions/hooks/useTransactions';
import { useWallets } from '@/features/wallets/hooks/useWallets';
import { WalletsPage } from '@/features/wallets/WalletsPage';
import { AppShell } from '@/shared/components/layout/AppShell';
import { ScopeToggle } from '@/shared/components/layout/ScopeToggle';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { ScopeProvider, useScope } from '@/shared/hooks/useScope';
import { ToastProvider, useToast } from '@/shared/hooks/useToast';

function KasFlowRoot() {
  const { scopeFilter } = useScope();
  const { showToast } = useToast();

  const [dbReady, setDbReady] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [locked, setLocked] = useState(() => isLockEnabled());
  const [activeTab, setActiveTab] = useState<AppTab>('beranda');
  const [activeSubView, setActiveSubView] = useState<SubView>(null);
  const [dompetHubOpen, setDompetHubOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionWithDetails | null>(null);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);

  const dashboard = useDashboard();
  const walletsHook = useWallets();
  const txHook = useTransactions();
  const budgetsHook = useBudgets();

  const refreshDashboard = dashboard.refresh;
  const refreshWallets = walletsHook.refresh;
  const refreshTx = txHook.refresh;
  const refreshBudgets = budgetsHook.refresh;

  const didInitRef = useRef(false);

  const refreshAll = useCallback(async () => {
    await Promise.all([
      refreshDashboard(),
      refreshWallets(),
      refreshTx(),
      refreshBudgets(),
    ]);
  }, [refreshDashboard, refreshWallets, refreshTx, refreshBudgets]);

  const initAppDatabase = useCallback(async () => {
    setDbError(null);
    try {
      await seedDatabase();
      setDbReady(true);
      await refreshAll();
    } catch (err) {
      console.error('Database init error:', err);
      setDbError(err instanceof Error ? err.message : 'Gagal membuka database lokal.');
    }
  }, [refreshAll]);

  useEffect(() => {
    if (didInitRef.current) return;
    didInitRef.current = true;
    void initAppDatabase();
  }, [initAppDatabase]);

  const handleSelectTab = (tab: AppTab) => {
    setActiveSubView(null);
    setActiveTab(tab);
  };

  const handleSelectHubModule = (subView: Exclude<SubView, null>) => {
    setActiveTab('dompet');
    setActiveSubView(subView);
  };

  const handleOpenQuickAdd = () => {
    setEditingTx(null);
    setQuickAddOpen(true);
  };

  const handleEditTransaction = (tx: TransactionWithDetails) => {
    setEditingTx(tx);
    setQuickAddOpen(true);
  };

  const handleSaveTransaction = async (input: CreateTransactionInput, editingId?: string) => {
    if (editingId) {
      await txHook.editTransaction(editingId, input);
      showToast('Transaksi diperbarui.', 'success');
    } else {
      await txHook.addTransaction(input);
      showToast('Transaksi dicatat.', 'success');
    }
    await refreshAll();
  };

  const handleDeleteTransaction = async (id: string) => {
    await txHook.removeTransaction(id);
    await refreshAll();
    showToast('Transaksi dihapus.', 'info');
  };

  const pageTitle = (() => {
    if (activeSubView === 'wallets') return 'Dompet & Rekening';
    if (activeSubView === 'debts') return 'Utang & Piutang';
    if (activeSubView === 'recurring') return 'Tagihan Rutin';
    if (activeSubView === 'budgets') return 'Limit Budget';
    if (activeSubView === 'goals') return 'Target Tabungan';
    if (activeSubView === 'investments') return 'Investasi & Aset';
    if (activeTab === 'riwayat') return 'Riwayat Mutasi';
    if (activeTab === 'laporan') return 'Laporan & Ekspor';
    return 'KasFlow';
  })();

  if (dbError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-kasflow-navy p-6 text-white">
        <div className="w-full max-w-sm rounded-card border border-slate-700 bg-kasflow-slate p-5 text-center">
          <p className="text-lg font-bold">Database Lokal Gagal Dibuka</p>
          <p className="mt-2 text-xs text-slate-300">{dbError}</p>
          <div className="mt-4">
            <Button type="button" fullWidth onClick={() => void initAppDatabase()}>
              Coba Lagi
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!dbReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-kasflow-navy text-white">
        <div className="text-center">
          <p className="text-2xl font-bold tracking-tight">KasFlow</p>
          <p className="mt-1 text-xs text-slate-300">Menyiapkan database lokal...</p>
        </div>
      </div>
    );
  }

  if (locked) {
    return <LockScreen onUnlock={() => setLocked(false)} />;
  }

  return (
    <AppShell
      title={pageTitle}
      activeTab={activeTab}
      activeSubView={activeSubView}
      dompetHubOpen={dompetHubOpen}
      onBack={activeSubView ? () => setActiveSubView(null) : undefined}
      onSelectTab={handleSelectTab}
      onOpenDompetHub={() => setDompetHubOpen(true)}
      onCloseDompetHub={() => setDompetHubOpen(false)}
      onSelectHubModule={handleSelectHubModule}
      onOpenQuickAdd={handleOpenQuickAdd}
    >
      {activeSubView === 'wallets' ? (
        <WalletsPage onDataChanged={() => void refreshAll()} />
      ) : activeSubView === 'debts' || activeSubView === 'recurring' ? (
        <DebtsPage
          initialSection={activeSubView === 'recurring' ? 'recurring' : 'debts'}
          wallets={walletsHook.allWallets}
          categories={txHook.categories}
          onDataChanged={() => void refreshAll()}
        />
      ) : activeSubView === 'budgets' ? (
        <div className="flex flex-col gap-3">
          <ScopeToggle />
          <Button type="button" fullWidth onClick={() => setBudgetModalOpen(true)}>
            <Plus size={18} />
            <span>Tambah Limit Budget</span>
          </Button>
          {budgetsHook.budgets.length === 0 ? (
            <EmptyState
              icon={<Gauge size={22} />}
              title="Belum ada limit budget"
              description="Atur batas pengeluaran harian, mingguan, bulanan, atau tahunan."
            />
          ) : (
            <div className="flex flex-col gap-2.5">
              {budgetsHook.budgets.map((b) => (
                <BudgetProgressCard
                  key={b.id}
                  budget={b}
                  onDelete={async (id) => {
                    await budgetsHook.deleteBudget(id);
                    await refreshDashboard();
                    showToast('Limit budget dihapus.', 'info');
                  }}
                />
              ))}
            </div>
          )}
          <BudgetFormModal
            open={budgetModalOpen}
            categories={txHook.categories}
            defaultScope={scopeFilter === 'business' ? 'business' : 'personal'}
            onClose={() => setBudgetModalOpen(false)}
            onSave={async (input) => {
              await budgetsHook.createBudget(input);
              await refreshDashboard();
              showToast('Limit budget disimpan.', 'success');
            }}
          />
        </div>
      ) : activeSubView === 'goals' ? (
        <GoalsPage />
      ) : activeSubView === 'investments' ? (
        <Card className="flex flex-col items-center gap-3 py-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-kasflow-badgeBg text-kasflow-badgeText">
            <TrendingUp size={22} />
          </div>
          <div>
            <h2 className="text-base font-bold text-kasflow-navy">
              Portofolio Investasi & Multi-Mata Uang
            </h2>
            <p className="mt-1 text-xs text-kasflow-muted">
              Modul ini disiapkan untuk Fase 3 dan diisolasi penuh agar tidak mencampuradukkan
              saldo kas likuid harian.
            </p>
          </div>
        </Card>
      ) : activeTab === 'beranda' ? (
        <DashboardPage
          data={dashboard.data}
          loading={dashboard.loading}
          onEditTransaction={handleEditTransaction}
          onNavigateSubView={(sv) => setActiveSubView(sv)}
          onViewHistory={() => setActiveTab('riwayat')}
        />
      ) : activeTab === 'riwayat' ? (
        <HistoryPage
          transactions={txHook.transactions}
          wallets={walletsHook.allWallets}
          categories={txHook.categories}
          filter={txHook.filter}
          loading={txHook.loading}
          onChangeFilter={txHook.setFilter}
          onEditTransaction={handleEditTransaction}
        />
      ) : (
               
      <ReportsPage
          transactions={txHook.transactions}
          wallets={walletsHook.allWallets}
          categories={txHook.categories}
          onNavigateSubView={(sv) => setActiveSubView(sv)}
          onRestored={() => void refreshAll()}
          onLockNow={() => setLocked(true)}
        />

      )}

      <QuickAddModal
        open={quickAddOpen}
        wallets={walletsHook.allWallets}
        categories={txHook.categories}
        editingTx={editingTx}
        onClose={() => setQuickAddOpen(false)}
        onSave={handleSaveTransaction}
        onDelete={handleDeleteTransaction}
        onCreateCategory={txHook.addCategory}
      />
    </AppShell>
  );
}

export default function App() {
  return (
    <ScopeProvider>
      <ToastProvider>
        <KasFlowRoot />
      </ToastProvider>
    </ScopeProvider>
  );
}
