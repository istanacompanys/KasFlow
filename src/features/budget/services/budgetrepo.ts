import { APP_CONFIG } from '@/core/constants/appConfig';
import { dbClient } from '@/core/db/client';
import type { Budget, BudgetWithProgress, CreateBudgetInput } from '@/core/types/budget';
import type { Category } from '@/core/types/category';
import type { ScopeFilter } from '@/core/types/common';
import type { Transaction } from '@/core/types/transaction';
import type { Wallet } from '@/core/types/wallet';
import { getCurrentMonthYear, parseLocalDate, toLocalDateString } from '@/core/utils/date';
import { generateId, validatePositiveAmount } from '@/core/utils/validation';

function isWithinPeriod(txDateStr: string, period: Budget['period'], monthYear: string): boolean {
  const txDateOnly = txDateStr.slice(0, 10);
  const todayStr = toLocalDateString();

  if (period === 'daily') {
    return txDateOnly === todayStr;
  }

  if (period === 'weekly') {
    const today = parseLocalDate(todayStr);
    const dayOfWeek = today.getDay();
    const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const monday = new Date(today);
    monday.setDate(today.getDate() - diffToMonday);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    const startStr = toLocalDateString(monday);
    const endStr = toLocalDateString(sunday);
    return txDateOnly >= startStr && txDateOnly <= endStr;
  }

  if (period === 'yearly') {
    const yearPrefix = monthYear.slice(0, 4);
    return txDateOnly.startsWith(yearPrefix);
  }

  // monthly
  return txDateOnly.startsWith(monthYear);
}

export async function getBudgetsWithProgress(
  scopeFilter: ScopeFilter = 'all',
  monthYear: string = getCurrentMonthYear()
): Promise<BudgetWithProgress[]> {
  const [budgets, transactions, wallets, categories] = await Promise.all([
    dbClient.getAll<Budget>('budgets'),
    dbClient.getAll<Transaction>('transactions'),
    dbClient.getAll<Wallet>('wallets'),
    dbClient.getAll<Category>('categories'),
  ]);

  const walletMap = new Map(wallets.map((w) => [w.id, w]));
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  const filteredBudgets = budgets.filter((b) => {
    if (scopeFilter !== 'all' && b.scope !== scopeFilter) return false;
    return b.month_year === monthYear || b.period !== 'monthly';
  });

  return filteredBudgets.map((b) => {
    const spent = transactions
      .filter((tx) => {
        if (tx.type !== 'expense') return false;
        const w = walletMap.get(tx.wallet_id);
        if (!w || w.scope !== b.scope) return false;
        if (b.category_id && tx.category_id !== b.category_id) return false;
        return isWithinPeriod(tx.date, b.period, b.month_year);
      })
      .reduce((sum, tx) => sum + tx.amount, 0);

    const pct = b.amount_limit > 0 ? Math.round((spent / b.amount_limit) * 100) : 0;
    const status: BudgetWithProgress['status'] =
      pct >= APP_CONFIG.BUDGET_OVER_PERCENT
        ? 'over'
        : pct >= APP_CONFIG.BUDGET_WARNING_PERCENT
          ? 'warning'
          : 'safe';

    const cat = b.category_id ? categoryMap.get(b.category_id) : undefined;

    return {
      ...b,
      category_name: cat?.name ?? null,
      spent_amount: spent,
      percentage: pct,
      status,
    };
  });
}

export async function createBudget(input: CreateBudgetInput): Promise<Budget> {
  const err = validatePositiveAmount(input.amount_limit, 'Batas limit budget');
  if (err) throw new Error(err);

  const budget: Budget = {
    id: generateId('bdg'),
    scope: input.scope,
    category_id: input.category_id ?? null,
    period: input.period,
    amount_limit: input.amount_limit,
    month_year: input.month_year,
  };

  await dbClient.insert('budgets', { ...budget });
  return budget;
}

export async function deleteBudget(id: string): Promise<void> {
  await dbClient.remove('budgets', id);
}
