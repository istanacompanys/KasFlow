import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CreateWalletInput, UpdateWalletInput, Wallet } from '@/core/types/wallet';
import { useScope } from '@/shared/hooks/useScope';
import {
  computeWalletSummary,
  createWallet as repoCreateWallet,
  deleteWallet as repoDeleteWallet,
  getAllWallets,
  updateWallet as repoUpdateWallet,
} from '../services/walletRepo';

export function useWallets() {
  const { scopeFilter } = useScope();
  const [allWallets, setAllWallets] = useState<Wallet[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAllWallets('all');
      setAllWallets(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const wallets = useMemo(() => {
    if (scopeFilter === 'all') return allWallets;
    return allWallets.filter((w) => w.scope === scopeFilter);
  }, [allWallets, scopeFilter]);

  const summary = useMemo(() => computeWalletSummary(wallets), [wallets]);

  const createWallet = useCallback(
    async (input: CreateWalletInput) => {
      const created = await repoCreateWallet(input);
      await refresh();
      return created;
    },
    [refresh]
  );

  const updateWallet = useCallback(
    async (id: string, patch: UpdateWalletInput) => {
      await repoUpdateWallet(id, patch);
      await refresh();
    },
    [refresh]
  );

  const deleteWallet = useCallback(
    async (id: string) => {
      await repoDeleteWallet(id);
      await refresh();
    },
    [refresh]
  );

  return {
    wallets,
    allWallets,
    summary,
    loading,
    refresh,
    createWallet,
    updateWallet,
    deleteWallet,
  };
}
