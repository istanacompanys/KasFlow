import type { Scope } from './common';

export type DebtType = 'debt' | 'receivable';
export type DebtStatus = 'unpaid' | 'paid';

export interface Debt {
  id: string;
  scope: Scope;
  type: DebtType;
  person_name: string;
  total_amount: number;
  paid_amount: number;
  due_date: string | null;
  status: DebtStatus;
  note: string | null;
  created_at: string;
}

export interface CreateDebtInput {
  scope: Scope;
  type: DebtType;
  person_name: string;
  total_amount: number;
  paid_amount?: number;
  due_date?: string | null;
  note?: string | null;
}

export type RecurringFrequency = 'weekly' | 'monthly' | 'yearly';

export interface RecurringBill {
  id: string;
  scope: Scope;
  wallet_id: string;
  category_id: string;
  name: string;
  amount: number;
  frequency: RecurringFrequency;
  next_due_date: string;
  is_active: number;
}

export interface CreateRecurringBillInput {
  scope: Scope;
  wallet_id: string;
  category_id: string;
  name: string;
  amount: number;
  frequency: RecurringFrequency;
  next_due_date: string;
  is_active?: number;
}

export interface Goal {
  id: string;
  scope: Scope;
  name: string;
  target_amount: number;
  current_amount: number;
  deadline: string | null;
  icon: string | null;
  created_at: string;
}

export interface CreateGoalInput {
  scope: Scope;
  name: string;
  target_amount: number;
  current_amount?: number;
  deadline?: string | null;
  icon?: string | null;
}
