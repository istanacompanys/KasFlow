import { useCallback, useEffect, useState } from 'react';
import type { Category, CreateCategoryInput } from '@/core/types/category';
import type {
  CreateTransactionInput,
  TransactionFilter,
  TransactionWithDetails,
} from '@/core/types/transaction';
import { useScope } from '@/shared/hooks/useScope';
import {
  createCategory as repoCreateCategory,
  createTransaction as repoCreateTransaction,
  deleteTransaction as repoDeleteTransaction,
  getCategories,
  getTransactionsWithDetails,
  updateTransaction as repoUpdateTransaction,
} from '../services/transactionRepo';

export function useTransactions(initialFilter?: TransactionFilter) {
  const { scopeFilter } = useScope();
  const [transactions, setTransactions] = useState<TransactionWithDetails[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<TransactionFilter>(initialFilter ?? {});

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [txList, catList] = await Promise.all([
        getTransactionsWithDetails({ ...filter, scope: scopeFilter }),
        getCategories(scopeFilter),
      ]);
      setTransactions(txList);
      setCategories(catList);
    } finally {
      setLoading(false);
    }
  }, [filter, scopeFilter]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addTransaction = useCallback(
    async (input: CreateTransactionInput) => {
      const created = await repoCreateTransaction(input);
      await refresh();
      return created;
    },
    [refresh]
  );

  const editTransaction = useCallback(
    async (id: string, input: CreateTransactionInput) => {
      const updated = await repoUpdateTransaction(id, input);
      await refresh();
      return updated;
    },
    [refresh]
  );

  const removeTransaction = useCallback(
    async (id: string) => {
      await repoDeleteTransaction(id);
      await refresh();
    },
    [refresh]
  );

  const addCategory = useCallback(
    async (input: CreateCategoryInput) => {
      const created = await repoCreateCategory(input);
      await refresh();
      return created;
    },
    [refresh]
  );

  return {
    transactions,
    categories,
    loading,
    filter,
    setFilter,
    refresh,
    addTransaction,
    editTransaction,
    removeTransaction,
    addCategory,
  };
}
