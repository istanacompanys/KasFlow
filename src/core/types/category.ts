import type { Scope } from './common';

export type CategoryScope = Scope | 'both';

export type CategoryType = 'income' | 'expense';

export interface Category {
  id: string;
  name: string;
  scope: CategoryScope;
  type: CategoryType;
  icon: string | null;
  color: string | null;
}

export interface CreateCategoryInput {
  name: string;
  scope: CategoryScope;
  type: CategoryType;
  icon?: string | null;
  color?: string | null;
}
