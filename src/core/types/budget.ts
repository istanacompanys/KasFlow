import type { Scope } from './common';

export type BudgetPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface Budget {
  id: string;
  scope: Scope;
  category_id: string | null;
  period: BudgetPeriod;
  amount_limit: number;
  month_year: string;
}

export interface BudgetWithProgress extends Budget {
  category_name: string | null;
  spent_amount: number;
  percentage: number;
  status: 'safe' | 'warning' | 'over';
}

export interface CreateBudgetInput {
  scope: Scope;
  category_id?: string | null;
  period: BudgetPeriod;
  amount_limit: number;
  month_year: string;
}
