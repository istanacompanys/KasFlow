import { useCallback, useEffect, useState } from 'react';
import type { BudgetWithProgress, CreateBudgetInput } from '@/core/types/budget';
import { getCurrentMonthYear } from '@/core/utils/date';
import { useScope } from '@/shared/hooks/useScope';
import {
  createBudget as repoCreateBudget,
  deleteBudget as repoDeleteBudget,
  getBudgetsWithProgress,
} from '../services/budgetRepo';

export function useBudgets(monthYear: string = getCurrentMonthYear()) {
  const { scopeFilter } = useScope();
  const [budgets, setBudgets] = useState<BudgetWithProgress[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getBudgetsWithProgress(scopeFilter, monthYear);
      setBudgets(data);
    } finally {
      setLoading(false);
    }
  }, [scopeFilter, monthYear]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const createBudget = useCallback(
    async (input: CreateBudgetInput) => {
      const created = await repoCreateBudget(input);
      await refresh();
      return created;
    },
    [refresh]
  );

  const deleteBudget = useCallback(
    async (id: string) => {
      await repoDeleteBudget(id);
      await refresh();
    },
    [refresh]
  );

  return {
    budgets,
    loading,
    refresh,
    createBudget,
    deleteBudget,
  };
}
