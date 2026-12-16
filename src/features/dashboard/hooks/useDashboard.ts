import { useCallback, useEffect, useState } from 'react';
import { APP_CONFIG } from '@/core/constants/appConfig';
import type { BudgetWithProgress } from '@/core/types/budget';
import type { Debt, Goal, RecurringBill } from '@/core/types/debt';
import type { TransactionWithDetails } from '@/core/types/transaction';
import { daysUntil, getCurrentMonthYear, toLocalDateString } from '@/core/utils/date';
import { getBudgetsWithProgress } from '@/features/budgets/services/budgetRepo';
import { getDebts } from '@/features/debts/services/debtRepo';
import { getRecurringBills } from '@/features/debts/services/recurringRepo';
import { getGoals } from '@/features/goals/services/goalRepo';
import { getTransactionsWithDetails } from '@/features/transactions/services/transactionRepo';
import {
  computeWalletSummary,
  getAllWallets,
  type WalletSummary,
} from '@/features/wallets/services/walletRepo';
import { useScope } from '@/shared/hooks/useScope';

export interface DashboardData {
  walletSummary: WalletSummary;
  todayIncome: number;
  todayExpense: number;
  monthIncome: number;
  monthExpense: number;
  todayTransactions: TransactionWithDetails[];
  budgets: BudgetWithProgress[];
  nearestGoal: Goal | null;
  upcomingBills: RecurringBill[];
  upcomingDebts: Debt[];
}

const EMPTY_SUMMARY: WalletSummary = {
  totalAvailableCash: 0,
  totalCreditCardLiability: 0,
  liquidWallets: [],
  creditCardWallets: [],
};

export function useDashboard() {
  const { scopeFilter } = useScope();
  const [data, setData] = useState<DashboardData>({
    walletSummary: EMPTY_SUMMARY,
    todayIncome: 0,
    todayExpense: 0,
    monthIncome: 0,
    monthExpense: 0,
    todayTransactions: [],
    budgets: [],
    nearestGoal: null,
    upcomingBills: [],
    upcomingDebts: [],
  });
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const todayStr = toLocalDateString();
      const monthStr = getCurrentMonthYear();

      const [wallets, txs, budgets, goals, bills, debts] = await Promise.all([
        getAllWallets(scopeFilter),
        getTransactionsWithDetails({ scope: scopeFilter }),
        getBudgetsWithProgress(scopeFilter, monthStr),
        getGoals(scopeFilter),
        getRecurringBills(scopeFilter),
        getDebts(scopeFilter),
      ]);

      const walletSummary = computeWalletSummary(wallets);

      let todayIncome = 0;
      let todayExpense = 0;
      let monthIncome = 0;
      let monthExpense = 0;
      const todayTransactions: TransactionWithDetails[] = [];

      for (const tx of txs) {
        const dateOnly = tx.date.slice(0, 10);
        if (dateOnly === todayStr) {
          todayTransactions.push(tx);
          if (tx.type === 'income') todayIncome += tx.amount;
          if (tx.type === 'expense') todayExpense += tx.amount;
        }
        if (dateOnly.startsWith(monthStr)) {
          if (tx.type === 'income') monthIncome += tx.amount;
          if (tx.type === 'expense') monthExpense += tx.amount;
        }
      }

      const activeGoals = goals.filter((g) => g.current_amount < g.target_amount);
      const nearestGoal = activeGoals[0] ?? goals[0] ?? null;

      const upcomingBills = bills.filter(
        (b) =>
          b.is_active === 1 &&
          daysUntil(b.next_due_date) <= APP_CONFIG.UPCOMING_BILL_WINDOW_DAYS
      );

      const upcomingDebts = debts.filter(
        (d) =>
          d.status === 'unpaid' &&
          d.due_date !== null &&
          daysUntil(d.due_date) <= APP_CONFIG.UPCOMING_BILL_WINDOW_DAYS
      );

      setData({
        walletSummary,
        todayIncome,
        todayExpense,
        monthIncome,
        monthExpense,
        todayTransactions,
        budgets,
        nearestGoal,
        upcomingBills,
        upcomingDebts,
      });
    } finally {
      setLoading(false);
    }
  }, [scopeFilter]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { data, loading, refresh };
}
