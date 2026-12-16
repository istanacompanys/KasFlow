import type { Scope } from './common';

export type WalletType = 'cash' | 'bank' | 'ewallet' | 'credit_card';

export interface Wallet {
  id: string;
  name: string;
  scope: Scope;
  type: WalletType;
  balance: number;
  icon: string | null;
  created_at: string;
}

export interface CreateWalletInput {
  name: string;
  scope: Scope;
  type: WalletType;
  balance?: number;
  icon?: string | null;
}

export interface UpdateWalletInput {
  name?: string;
  scope?: Scope;
  type?: WalletType;
  balance?: number;
  icon?: string | null;
}
