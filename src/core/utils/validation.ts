import type { CreateTransactionInput } from '../types/transaction';
import type { CreateWalletInput } from '../types/wallet';

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function validatePositiveAmount(amount: number, label = 'Nominal'): string | null {
  if (!Number.isFinite(amount) || amount <= 0) {
    return `${label} harus lebih dari 0.`;
  }
  return null;
}

export function validateRequiredText(value: string, label = 'Kolom'): string | null {
  if (!value || !value.trim()) {
    return `${label} wajib diisi.`;
  }
  return null;
}

export function validateWalletInput(input: CreateWalletInput): string | null {
  const nameErr = validateRequiredText(input.name, 'Nama dompet');
  if (nameErr) return nameErr;
  if (input.balance !== undefined && !Number.isFinite(input.balance)) {
    return 'Saldo awal tidak valid.';
  }
  return null;
}

export function validateTransactionInput(input: CreateTransactionInput): string | null {
  const amountErr = validatePositiveAmount(input.amount, 'Nominal transaksi');
  if (amountErr) return amountErr;

  if (!input.wallet_id) {
    return 'Dompet asal wajib dipilih.';
  }

  if (input.type === 'transfer') {
    if (!input.to_wallet_id) {
      return 'Dompet tujuan wajib dipilih untuk transfer.';
    }
    if (input.wallet_id === input.to_wallet_id) {
      return 'Dompet asal dan tujuan tidak boleh sama.';
    }
  } else if (!input.category_id) {
    return 'Kategori wajib dipilih.';
  }

  if (!input.date) {
    return 'Tanggal transaksi wajib diisi.';
  }

  return null;
}
