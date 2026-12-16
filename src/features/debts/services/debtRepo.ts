import { dbClient } from '@/core/db/client';
import type { ScopeFilter } from '@/core/types/common';
import type { CreateDebtInput, Debt } from '@/core/types/debt';
import { toLocalISOString } from '@/core/utils/date';
import { generateId, validatePositiveAmount, validateRequiredText } from '@/core/utils/validation';

export async function getDebts(scopeFilter: ScopeFilter = 'all'): Promise<Debt[]> {
  const rows = await dbClient.getAll<Debt>('debts');
  const filtered = scopeFilter === 'all' ? rows : rows.filter((d) => d.scope === scopeFilter);
  return filtered.sort((a, b) => {
    if (a.status !== b.status) return a.status === 'unpaid' ? -1 : 1;
    return b.created_at.localeCompare(a.created_at);
  });
}

export async function createDebt(input: CreateDebtInput): Promise<Debt> {
  const nameErr = validateRequiredText(input.person_name, 'Nama pihak terkait');
  if (nameErr) throw new Error(nameErr);

  const amountErr = validatePositiveAmount(input.total_amount, 'Nominal pokok');
  if (amountErr) throw new Error(amountErr);

  const paid = Math.max(0, input.paid_amount ?? 0);
  const status: Debt['status'] = paid >= input.total_amount ? 'paid' : 'unpaid';

  const debt: Debt = {
    id: generateId('dbt'),
    scope: input.scope,
    type: input.type,
    person_name: input.person_name.trim(),
    total_amount: input.total_amount,
    paid_amount: paid,
    due_date: input.due_date || null,
    status,
    note: input.note?.trim() || null,
    created_at: toLocalISOString(),
  };

  await dbClient.insert('debts', { ...debt });
  return debt;
}

export async function addDebtInstallment(id: string, amount: number): Promise<Debt> {
  const err = validatePositiveAmount(amount, 'Nominal cicilan');
  if (err) throw new Error(err);

  const existing = await dbClient.getById<Debt>('debts', id);
  if (!existing) throw new Error('Catatan utang/piutang tidak ditemukan.');

  const nextPaid = Math.min(existing.total_amount, existing.paid_amount + amount);
  const nextStatus: Debt['status'] = nextPaid >= existing.total_amount ? 'paid' : 'unpaid';

  await dbClient.update<Debt & Record<string, unknown>>('debts', id, {
    paid_amount: nextPaid,
    status: nextStatus,
  });

  return {
    ...existing,
    paid_amount: nextPaid,
    status: nextStatus,
  };
}

export async function deleteDebt(id: string): Promise<void> {
  await dbClient.remove('debts', id);
}
