import { dbClient } from '@/core/db/client';
import type { Category, CategoryType, CreateCategoryInput } from '@/core/types/category';
import type {
  CreateTransactionInput,
  CrossScopeTag,
  Transaction,
  TransactionFilter,
  TransactionWithDetails,
} from '@/core/types/transaction';
import type { Wallet } from '@/core/types/wallet';
import { toLocalISOString } from '@/core/utils/date';
import { generateId, validateTransactionInput } from '@/core/utils/validation';
import { adjustWalletBalance, getWalletById } from '@/features/wallets/services/walletRepo';

function computeBalanceDelta(
  walletType: Wallet['type'],
  txType: Transaction['type'],
  amount: number,
  role: 'source' | 'destination'
): number {
  const isCreditCard = walletType === 'credit_card';

  if (txType === 'income') {
    return isCreditCard ? -amount : amount;
  }
  if (txType === 'expense') {
    return isCreditCard ? amount : -amount;
  }
  if (role === 'source') {
    return isCreditCard ? amount : -amount;
  }
  return isCreditCard ? -amount : amount;
}

export async function getCategories(
  scope?: 'personal' | 'business' | 'all',
  type?: CategoryType
): Promise<Category[]> {
  const all = await dbClient.getAll<Category>('categories');
  return all.filter((cat) => {
    if (type && cat.type !== type) return false;
    if (scope && scope !== 'all' && cat.scope !== 'both' && cat.scope !== scope) {
      return false;
    }
    return true;
  });
}

export async function createCategory(input: CreateCategoryInput): Promise<Category> {
  if (!input.name.trim()) throw new Error('Nama kategori wajib diisi.');
  const cat: Category = {
    id: generateId('cat'),
    name: input.name.trim(),
    scope: input.scope,
    type: input.type,
    icon: input.icon ?? 'Tag',
    color: input.color ?? '#2563EB',
  };
  await dbClient.insert('categories', { ...cat });
  return cat;
}

export async function getTransactionsWithDetails(
  filter?: TransactionFilter
): Promise<TransactionWithDetails[]> {
  const [transactions, wallets, categories] = await Promise.all([
    dbClient.getAll<Transaction>('transactions'),
    dbClient.getAll<Wallet>('wallets'),
    dbClient.getAll<Category>('categories'),
  ]);

  const walletMap = new Map(wallets.map((w) => [w.id, w]));
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  const enriched: TransactionWithDetails[] = transactions.map((tx) => {
    const src = walletMap.get(tx.wallet_id);
    const dst = tx.to_wallet_id ? walletMap.get(tx.to_wallet_id) : undefined;
    const cat = tx.category_id ? categoryMap.get(tx.category_id) : undefined;

    let crossScopeTag: CrossScopeTag | null = null;
    if (tx.type === 'transfer' && src && dst && src.scope !== dst.scope) {
      crossScopeTag =
        src.scope === 'business' && dst.scope === 'personal' ? 'prive' : 'setor_modal';
    }

    return {
      ...tx,
      wallet_name: src?.name ?? 'Dompet Dihapus',
      wallet_scope: src?.scope ?? 'personal',
      to_wallet_name: dst?.name ?? null,
      to_wallet_scope: dst?.scope ?? null,
      category_name: cat?.name ?? (tx.type === 'transfer' ? 'Transfer' : 'Tanpa Kategori'),
      category_icon: cat?.icon ?? null,
      category_color: cat?.color ?? null,
      cross_scope_tag: crossScopeTag,
    };
  });

  const filtered = enriched.filter((tx) => {
    if (filter?.scope && filter.scope !== 'all') {
      const matchesSrc = tx.wallet_scope === filter.scope;
      const matchesDst = tx.to_wallet_scope === filter.scope;
      if (!matchesSrc && !matchesDst) return false;
    }
    if (filter?.type && filter.type !== 'all' && tx.type !== filter.type) {
      return false;
    }
    if (filter?.wallet_id && filter.wallet_id !== 'all') {
      if (tx.wallet_id !== filter.wallet_id && tx.to_wallet_id !== filter.wallet_id) {
        return false;
      }
    }
    if (filter?.category_id && filter.category_id !== 'all' && tx.category_id !== filter.category_id) {
      return false;
    }
    const txDateOnly = tx.date.slice(0, 10);
    if (filter?.start_date && txDateOnly < filter.start_date) return false;
    if (filter?.end_date && txDateOnly > filter.end_date) return false;
    if (filter?.search && filter.search.trim()) {
      const q = filter.search.trim().toLowerCase();
      const hay = [tx.note ?? '', tx.category_name ?? '', tx.wallet_name, tx.to_wallet_name ?? '']
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return filtered.sort((a, b) => {
    const dateCmp = b.date.localeCompare(a.date);
    if (dateCmp !== 0) return dateCmp;
    return b.created_at.localeCompare(a.created_at);
  });
}

/**
 * Helper internal: harus dipanggil DI DALAM dbClient.withWriteLock(...).
 */
export async function createTransactionUnlocked(
  input: CreateTransactionInput
): Promise<Transaction> {
  const err = validateTransactionInput(input);
  if (err) throw new Error(err);

  const srcWallet = await getWalletById(input.wallet_id);
  if (!srcWallet) throw new Error('Dompet asal tidak ditemukan.');

  let dstWallet: Wallet | null = null;
  if (input.type === 'transfer') {
    dstWallet = input.to_wallet_id ? await getWalletById(input.to_wallet_id) : null;
    if (!dstWallet) throw new Error('Dompet tujuan tidak ditemukan.');
  }

  const tx: Transaction = {
    id: generateId('tx'),
    wallet_id: input.wallet_id,
    to_wallet_id: input.type === 'transfer' ? (input.to_wallet_id ?? null) : null,
    category_id: input.type === 'transfer' ? null : (input.category_id ?? null),
    type: input.type,
    amount: input.amount,
    note: input.note?.trim() || null,
    date: input.date,
    created_at: toLocalISOString(),
  };

  await dbClient.insert('transactions', { ...tx });

  const appliedDeltas: { id: string; delta: number }[] = [];
  try {
    const srcDelta = computeBalanceDelta(srcWallet.type, tx.type, tx.amount, 'source');
    await adjustWalletBalance(srcWallet.id, srcDelta);
    appliedDeltas.push({ id: srcWallet.id, delta: srcDelta });

    if (tx.type === 'transfer' && dstWallet) {
      const dstDelta = computeBalanceDelta(dstWallet.type, tx.type, tx.amount, 'destination');
      await adjustWalletBalance(dstWallet.id, dstDelta);
      appliedDeltas.push({ id: dstWallet.id, delta: dstDelta });
    }
  } catch (applyErr) {
    for (const item of appliedDeltas.reverse()) {
      await adjustWalletBalance(item.id, -item.delta).catch(() => undefined);
    }
    await dbClient.remove('transactions', tx.id).catch(() => undefined);
    throw applyErr;
  }

  return tx;
}

export async function createTransaction(input: CreateTransactionInput): Promise<Transaction> {
  return dbClient.withWriteLock(() => createTransactionUnlocked(input));
}

export async function deleteTransaction(id: string): Promise<void> {
  return dbClient.withWriteLock(async () => {
    const existing = await dbClient.getById<Transaction>('transactions', id);
    if (!existing) return;

    const srcWallet = await getWalletById(existing.wallet_id);
    const dstWallet =
      existing.type === 'transfer' && existing.to_wallet_id
        ? await getWalletById(existing.to_wallet_id)
        : null;

    const appliedDeltas: { id: string; delta: number }[] = [];
    try {
      if (srcWallet) {
        const revertSrc = -computeBalanceDelta(
          srcWallet.type,
          existing.type,
          existing.amount,
          'source'
        );
        await adjustWalletBalance(srcWallet.id, revertSrc);
        appliedDeltas.push({ id: srcWallet.id, delta: revertSrc });
      }
      if (dstWallet) {
        const revertDst = -computeBalanceDelta(
          dstWallet.type,
          existing.type,
          existing.amount,
          'destination'
        );
        await adjustWalletBalance(dstWallet.id, revertDst);
        appliedDeltas.push({ id: dstWallet.id, delta: revertDst });
      }
      await dbClient.remove('transactions', id);
    } catch (err) {
      for (const item of appliedDeltas.reverse()) {
        await adjustWalletBalance(item.id, -item.delta).catch(() => undefined);
      }
      throw err;
    }
  });
}

export async function updateTransaction(
  id: string,
  input: CreateTransactionInput
): Promise<Transaction> {
  return dbClient.withWriteLock(async () => {
    const err = validateTransactionInput(input);
    if (err) throw new Error(err);

    const existing = await dbClient.getById<Transaction>('transactions', id);
    if (!existing) throw new Error('Transaksi lama tidak ditemukan.');

    const newSrcWallet = await getWalletById(input.wallet_id);
    if (!newSrcWallet) throw new Error('Dompet asal tidak ditemukan.');

    let newDstWallet: Wallet | null = null;
    if (input.type === 'transfer') {
      newDstWallet = input.to_wallet_id ? await getWalletById(input.to_wallet_id) : null;
      if (!newDstWallet) throw new Error('Dompet tujuan tidak ditemukan.');
    }

    const oldSrcWallet = await getWalletById(existing.wallet_id);
    const oldDstWallet =
      existing.type === 'transfer' && existing.to_wallet_id
        ? await getWalletById(existing.to_wallet_id)
        : null;

    const deltaByWallet = new Map<string, number>();
    const addDelta = (walletId: string, delta: number) => {
      deltaByWallet.set(walletId, (deltaByWallet.get(walletId) ?? 0) + delta);
    };

    if (oldSrcWallet) {
      addDelta(
        oldSrcWallet.id,
        -computeBalanceDelta(oldSrcWallet.type, existing.type, existing.amount, 'source')
      );
    }
    if (oldDstWallet) {
      addDelta(
        oldDstWallet.id,
        -computeBalanceDelta(oldDstWallet.type, existing.type, existing.amount, 'destination')
      );
    }

    addDelta(
      newSrcWallet.id,
      computeBalanceDelta(newSrcWallet.type, input.type, input.amount, 'source')
    );
    if (input.type === 'transfer' && newDstWallet) {
      addDelta(
        newDstWallet.id,
        computeBalanceDelta(newDstWallet.type, input.type, input.amount, 'destination')
      );
    }

    const updated: Transaction = {
      id: existing.id,
      wallet_id: input.wallet_id,
      to_wallet_id: input.type === 'transfer' ? (input.to_wallet_id ?? null) : null,
      category_id: input.type === 'transfer' ? null : (input.category_id ?? null),
      type: input.type,
      amount: input.amount,
      note: input.note?.trim() || null,
      date: input.date,
      created_at: existing.created_at,
    };

    await dbClient.update<Transaction & Record<string, unknown>>('transactions', id, {
      ...updated,
    } as Record<string, unknown>);

    const appliedDeltas: { id: string; delta: number }[] = [];
    try {
      for (const [walletId, delta] of deltaByWallet.entries()) {
        if (delta !== 0) {
          await adjustWalletBalance(walletId, delta);
          appliedDeltas.push({ id: walletId, delta });
        }
      }
    } catch (applyErr) {
      for (const item of appliedDeltas.reverse()) {
        await adjustWalletBalance(item.id, -item.delta).catch(() => undefined);
      }
      await dbClient
        .update<Transaction & Record<string, unknown>>('transactions', id, {
          ...existing,
        } as Record<string, unknown>)
        .catch(() => undefined);
      throw applyErr;
    }

    return updated;
  });
}
