import type { Scope } from './common';

export type TransactionType = 'income' | 'expense' | 'transfer';

export type CrossScopeTag = 'prive' | 'setor_modal';

export interface Transaction {
  id: string;
  wallet_id: string;
  to_wallet_id: string | null;
  category_id: string | null;
  type: TransactionType;
  amount: number;
  note: string | null;
  date: string;
  created_at: string;
}

export interface TransactionWithDetails extends Transaction {
  wallet_name: string;
  wallet_scope: Scope;
  to_wallet_name: string | null;
  to_wallet_scope: Scope | null;
  category_name: string | null;
  category_icon: string | null;
  category_color: string | null;
  cross_scope_tag: CrossScopeTag | null;
}

export interface CreateTransactionInput {
  wallet_id: string;
  to_wallet_id?: string | null;
  category_id?: string | null;
  type: TransactionType;
  amount: number;
  note?: string | null;
  date: string;
}

export interface TransactionFilter {
  scope?: Scope | 'all';
  type?: TransactionType | 'all';
  wallet_id?: string | 'all';
  category_id?: string | 'all';
  start_date?: string;
  end_date?: string;
  search?: string;
}
