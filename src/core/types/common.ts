export type Scope = 'personal' | 'business';

export type ScopeFilter = 'all' | Scope;

export type AppTab = 'beranda' | 'riwayat' | 'dompet' | 'laporan';

export type SubView =
  | null
  | 'calendar'
  | 'wallets'
  | 'debts'
  | 'recurring'
  | 'budgets'
  | 'goals'
  | 'investments';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}
