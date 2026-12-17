import { dbClient } from '@/core/db/client';
import type { ScopeFilter } from '@/core/types/common';
import type { Transaction } from '@/core/types/transaction';
import type { CreateWalletInput, UpdateWalletInput, Wallet } from '@/core/types/wallet';
import { toLocalISOString } from '@/core/utils/date';
import { generateId, validateWalletInput } from '@/core/utils/validation';

export interface WalletSummary {
  totalAvailableCash: number;
  totalCreditCardLiability: number;
  liquidWallets: Wallet[];
  creditCardWallets: Wallet[];
}

export async function getAllWallets(scopeFilter: ScopeFilter = 'all'): Promise<Wallet[]> {
  const rows = await dbClient.getAll<Wallet>('wallets');
  const sorted = [...rows].sort((a, b) => a.created_at.localeCompare(b.created_at));
  if (scopeFilter === 'all') return sorted;
  return sorted.filter((w) => w.scope === scopeFilter);
}

export async function getWalletById(id: string): Promise<Wallet | null> {
  return dbClient.getById<Wallet>('wallets', id);
}

export async function createWallet(input: CreateWalletInput): Promise<Wallet> {
  const err = validateWalletInput(input);
  if (err) throw new Error(err);

  const wallet: Wallet = {
    id: generateId('wal'),
    name: input.name.trim(),
    scope: input.scope,
    type: input.type,
    balance: input.balance ?? 0,
    icon: input.icon ?? null,
    created_at: toLocalISOString(),
  };

  await dbClient.insert('wallets', { ...wallet });
  return wallet;
}

export async function updateWallet(id: string, patch: UpdateWalletInput): Promise<void> {
  const cleanPatch: UpdateWalletInput = { ...patch };
  if (cleanPatch.name !== undefined) {
    if (!cleanPatch.name.trim()) throw new Error('Nama dompet wajib diisi.');
    cleanPatch.name = cleanPatch.name.trim();
  }
  await dbClient.update<Wallet & Record<string, unknown>>(
    'wallets',
    id,
    { ...cleanPatch } as Record<string, unknown>
  );
}

export async function adjustWalletBalance(id: string, delta: number): Promise<void> {
  const wallet = await getWalletById(id);
  if (!wallet) throw new Error('Dompet tidak ditemukan.');
  const nextBalance = wallet.balance + delta;
  await dbClient.update<Wallet & Record<string, unknown>>('wallets', id, {
    balance: nextBalance,
  });
}

export async function deleteWallet(id: string): Promise<void> {
  const allTx = await dbClient.getAll<Transaction>('transactions');
  const used = allTx.some((tx) => tx.wallet_id === id || tx.to_wallet_id === id);
  if (used) {
    throw new Error('Dompet tidak bisa dihapus karena masih memiliki riwayat transaksi.');
  }
  await dbClient.remove('wallets', id);
}

export function computeWalletSummary(wallets: Wallet[]): WalletSummary {
  const liquidWallets = wallets.filter((w) => w.type !== 'credit_card');
  const creditCardWallets = wallets.filter((w) => w.type === 'credit_card');

  const totalAvailableCash = liquidWallets.reduce((sum, w) => sum + w.balance, 0);
  const totalCreditCardLiability = creditCardWallets.reduce((sum, w) => sum + w.balance, 0);

  return {
    totalAvailableCash,
    totalCreditCardLiability,
    liquidWallets,
    creditCardWallets,
  };
}
