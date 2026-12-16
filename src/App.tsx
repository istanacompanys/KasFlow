import { useCallback, useEffect, useState } from 'react';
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

  const refreshAll = useCallback(async () => {
    await Promise.all([
      dashboard.refresh(),
      walletsHook.refresh(),
      txHook.refresh(),
      budgetsHook.refresh(),
    ]);
  }, [dashboard, walletsHook, txHook, budgetsHook]);

  useEffect(() => {
    let mounted = true;
    seedDatabase()
      .then(async () => {
        if (!mounted) return;
        setDbReady(true);
        await refreshAll();
      })
      .catch((err) => {
        console.error('Database init error:', err);
      });
    return () => {
      mounted = false;
    };
  }, []);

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
    showToast('
