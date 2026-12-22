import { dbClient } from '@/core/db/client';
import type { Category } from '@/core/types/category';
import { createTransactionUnlocked } from '@/features/transactions/services/transactionRepo';
import type { ParsedStatementRow } from './parseStatementCsv';

export interface ImportStatementOptions {
  walletId: string;
  incomeCategoryId: string;
  expenseCategoryId: string;
  rows: ParsedStatementRow[];
}

export async function importStatementRows(
  options: ImportStatementOptions
): Promise<{ importedCount: number }> {
  const selectedRows = options.rows.filter((r) => r.selected && r.amount > 0);
  if (selectedRows.length === 0) {
    throw new Error('Pilih minimal 1 transaksi untuk diimpor.');
  }

  let importedCount = 0;
  await dbClient.withWriteLock(async () => {
    for (const row of selectedRows) {
      await createTransactionUnlocked({
        type: row.type,
        wallet_id: options.walletId,
        category_id:
          row.type === 'income' ? options.incomeCategoryId : options.expenseCategoryId,
        amount: row.amount,
        date: `${row.date}T12:00:00`,
        note: row.description,
      });
      importedCount++;
    }
  });

  return { importedCount };
}

export function pickDefaultCategories(
  categories: Category[],
  scope: 'personal' | 'business'
): { incomeId: string; expenseId: string } {
  const income =
    categories.find((c) => c.type === 'income' && (c.scope === scope || c.scope === 'both')) ??
    categories.find((c) => c.type === 'income');
  const expense =
    categories.find((c) => c.type === 'expense' && (c.scope === scope || c.scope === 'both')) ??
    categories.find((c) => c.type === 'expense');

  return {
    incomeId: income?.id ?? '',
    expenseId: expense?.id ?? '',
  };
}
