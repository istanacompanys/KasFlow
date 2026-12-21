import { APP_CONFIG } from '@/core/constants/appConfig';
import { dbClient } from '@/core/db/client';
import type { ScopeFilter } from '@/core/types/common';
import type { CreateRecurringBillInput, RecurringBill } from '@/core/types/debt';
import { addFrequencyToDate, daysUntil, toLocalDateString } from '@/core/utils/date';
import { generateId, validatePositiveAmount, validateRequiredText } from '@/core/utils/validation';
import { createTransactionUnlocked } from '@/features/transactions/services/transactionRepo';

const payingBillIds = new Set<string>();

export async function getRecurringBills(
  scopeFilter: ScopeFilter = 'all'
): Promise<RecurringBill[]> {
  const rows = await dbClient.getAll<RecurringBill>('recurring_bills');
  const filtered = scopeFilter === 'all' ? rows : rows.filter((r) => r.scope === scopeFilter);
  return filtered.sort((a, b) => a.next_due_date.localeCompare(b.next_due_date));
}

export async function createRecurringBill(
  input: CreateRecurringBillInput
): Promise<RecurringBill> {
  const nameErr = validateRequiredText(input.name, 'Nama tagihan');
  if (nameErr) throw new Error(nameErr);

  const amountErr = validatePositiveAmount(input.amount, 'Estimasi tagihan');
  if (amountErr) throw new Error(amountErr);

  if (!input.wallet_id) throw new Error('Dompet default wajib dipilih.');
  if (!input.category_id) throw new Error('Kategori tagihan wajib dipilih.');

  const bill: RecurringBill = {
    id: generateId('rec'),
    scope: input.scope,
    wallet_id: input.wallet_id,
    category_id: input.category_id,
    name: input.name.trim(),
    amount: input.amount,
    frequency: input.frequency,
    next_due_date: input.next_due_date,
    is_active: input.is_active ?? 1,
  };

  await dbClient.insert('recurring_bills', { ...bill });
  return bill;
}

export async function toggleRecurringBillActive(id: string, active: boolean): Promise<void> {
  await dbClient.update<RecurringBill & Record<string, unknown>>('recurring_bills', id, {
    is_active: active ? 1 : 0,
  });
}

export async function markRecurringBillPaid(id: string): Promise<void> {
  if (payingBillIds.has(id)) {
    throw new Error('Pembayaran tagihan sedang diproses.');
  }
  payingBillIds.add(id);

  try {
    await dbClient.withWriteLock(async () => {
      const bill = await dbClient.getById<RecurringBill>('recurring_bills', id);
      if (!bill) throw new Error('Tagihan rutin tidak ditemukan.');

      const previousDueDate = bill.next_due_date;
      const nextDue = addFrequencyToDate(previousDueDate, bill.frequency);

      // Majukan jatuh tempo terlebih dahulu di dalam write lock
      await dbClient.update<RecurringBill & Record<string, unknown>>('recurring_bills', id, {
        next_due_date: nextDue,
      });

      const today = toLocalDateString();
      try {
        await createTransactionUnlocked({
          type: 'expense',
          wallet_id: bill.wallet_id,
          category_id: bill.category_id,
          amount: bill.amount,
          date: `${today}T12:00:00`,
          note: `Tagihan rutin: ${bill.name}`,
        });
      } catch (err) {
        await dbClient
          .update<RecurringBill & Record<string, unknown>>('recurring_bills', id, {
            next_due_date: previousDueDate,
          })
          .catch(() => undefined);
        throw err;
      }
    });
  } finally {
    payingBillIds.delete(id);
  }
}

export async function deleteRecurringBill(id: string): Promise<void> {
  await dbClient.remove('recurring_bills', id);
}

export function groupRecurringBills(bills: RecurringBill[]) {
  const active = bills.filter((b) => b.is_active === 1);
  const paused = bills.filter((b) => b.is_active === 0);

  const dueSoon = active.filter(
    (b) => daysUntil(b.next_due_date) <= APP_CONFIG.UPCOMING_BILL_WINDOW_DAYS
  );
  const scheduled = active.filter(
    (b) => daysUntil(b.next_due_date) > APP_CONFIG.UPCOMING_BILL_WINDOW_DAYS
  );

  return { dueSoon, scheduled, paused };
}
