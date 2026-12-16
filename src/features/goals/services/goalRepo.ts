import { dbClient } from '@/core/db/client';
import type { ScopeFilter } from '@/core/types/common';
import type { CreateGoalInput, Goal } from '@/core/types/debt';
import { toLocalISOString } from '@/core/utils/date';
import { generateId, validatePositiveAmount, validateRequiredText } from '@/core/utils/validation';

export async function getGoals(scopeFilter: ScopeFilter = 'all'): Promise<Goal[]> {
  const rows = await dbClient.getAll<Goal>('goals');
  const filtered = scopeFilter === 'all' ? rows : rows.filter((g) => g.scope === scopeFilter);
  return filtered.sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export async function createGoal(input: CreateGoalInput): Promise<Goal> {
  const nameErr = validateRequiredText(input.name, 'Nama target tabungan');
  if (nameErr) throw new Error(nameErr);

  const targetErr = validatePositiveAmount(input.target_amount, 'Target dana');
  if (targetErr) throw new Error(targetErr);

  const goal: Goal = {
    id: generateId('gol'),
    scope: input.scope,
    name: input.name.trim(),
    target_amount: input.target_amount,
    current_amount: Math.max(0, input.current_amount ?? 0),
    deadline: input.deadline || null,
    icon: input.icon ?? 'Target',
    created_at: toLocalISOString(),
  };

  await dbClient.insert('goals', { ...goal });
  return goal;
}

export async function addGoalProgress(id: string, amount: number): Promise<Goal> {
  const err = validatePositiveAmount(amount, 'Nominal tabungan');
  if (err) throw new Error(err);

  const existing = await dbClient.getById<Goal>('goals', id);
  if (!existing) throw new Error('Target tabungan tidak ditemukan.');

  const nextCurrent = existing.current_amount + amount;
  await dbClient.update<Goal & Record<string, unknown>>('goals', id, {
    current_amount: nextCurrent,
  });

  return {
    ...existing,
    current_amount: nextCurrent,
  };
}

export async function deleteGoal(id: string): Promise<void> {
  await dbClient.remove('goals', id);
}
