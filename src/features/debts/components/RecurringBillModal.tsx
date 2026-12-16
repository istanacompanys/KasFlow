import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { Category } from '@/core/types/category';
import type { Scope } from '@/core/types/common';
import type { CreateRecurringBillInput, RecurringFrequency } from '@/core/types/debt';
import type { Wallet } from '@/core/types/wallet';
import { toLocalDateString } from '@/core/utils/date';
import { Button } from '@/shared/components/ui/Button';
import { Modal } from '@/shared/components/ui/Modal';

interface RecurringBillModalProps {
  open: boolean;
  wallets: Wallet[];
  categories: Category[];
  defaultScope?: Scope;
  onClose: () => void;
  onSave: (input: CreateRecurringBillInput) => Promise<void>;
}

export function RecurringBillModal({
  open,
  wallets,
  categories,
  defaultScope = 'personal',
  onClose,
  onSave,
}: RecurringBillModalProps) {
  const [scope, setScope] = useState<Scope>(defaultScope);
  const [name, setName] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [nextDueDate, setNextDueDate] = useState(toLocalDateString());
  const [walletId, setWalletId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const scopedWallets = useMemo(
    () => wallets.filter((w) => w.scope === scope),
    [wallets, scope]
  );

  const scopedCategories = useMemo(
    () =>
      categories.filter(
        (c) => c.type === 'expense' && (c.scope === 'both' || c.scope === scope)
      ),
    [categories, scope]
  );

  useEffect(() => {
    if (!open) return;
    setError(null);
    setScope(defaultScope);
    setName('');
    setAmountStr('');
    setFrequency('monthly');
    setNextDueDate(toLocalDateString());
  }, [open, defaultScope]);

  useEffect(() => {
    if (scopedWallets.length > 0 && !scopedWallets.some((w) => w.id === walletId)) {
      setWalletId(scopedWallets[0].id);
    } else if (scopedWallets.length === 0 && wallets[0]) {
      setWalletId(wallets[0].id);
    }
  }, [scopedWallets, wallets, walletId]);

  useEffect(() => {
    if (scopedCategories.length > 0 && !scopedCategories.some((c) => c.id === categoryId)) {
      setCategoryId(scopedCategories[0].id);
    }
  }, [scopedCategories, categoryId]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const amount = Number(amountStr.replace(/[^\d]/g, ''));
    if (!amount || amount <= 0) {
      setError('Estimasi nominal tagihan harus lebih dari 0.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        scope,
        wallet_id: walletId,
        category_id: categoryId,
        name,
        amount,
        frequency,
        next_due_date: nextDueDate,
        is_active: 1,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan tagihan rutin.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Tambah Tagihan Rutin">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        {error && (
          <div className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-kasflow-danger">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          {(['personal', 'business'] as Scope[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setScope(s)}
              className={`min-h-[44px] rounded-xl border text-xs font-semibold ${
                scope === s
                  ? 'border-kasflow-navy bg-kasflow-navy text-white'
                  : 'border-kasflow-border bg-kasflow-surface text-kasflow-muted'
              }`}
            >
              {s === 'personal' ? 'Pribadi' : 'Usaha'}
            </button>
          ))}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-kasflow-muted">
            Nama Tagihan
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Mis. Listrik PLN, WiFi, Sewa Toko"
            className="min-h-[48px] w-full rounded-xl border border-kasflow-border px-3.5 text-sm"
            required
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-kasflow-muted">
            Estimasi Nominal (Rp)
          </label>
          <input
            type="number"
            inputMode="numeric"
            value={amountStr}
            onChange={(e) => setAmountStr(e.target.value)}
            placeholder="0"
            className="min-h-[48px] w-full rounded-xl border border-kasflow-border px-3.5 text-base font-bold tabular-nums"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-kasflow-muted">
              Frekuensi
            </label>
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as RecurringFrequency)}
              className="min-h-[48px] w-full rounded-xl border border-kasflow-border bg-white px-3 text-sm"
            >
              <option value="weekly">Mingguan</option>
              <option value="monthly">Bulanan</option>
              <option value="yearly">Tahunan</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-kasflow-muted">
              Jatuh Tempo Berikutnya
            </label>
            <input
              type="date"
              value={nextDueDate}
              onChange={(e) => setNextDueDate(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-kasflow-border px-3 text-sm"
              required
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-kasflow-muted">
            Dompet Default Pendebetan
          </label>
          <select
            value={walletId}
            onChange={(e) => setWalletId(e.target.value)}
            className="min-h-[48px] w-full rounded-xl border border-kasflow-border bg-white px-3 text-sm"
          >
            {(scopedWallets.length > 0 ? scopedWallets : wallets).map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-kasflow-muted">
            Kategori Pengeluaran
          </label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="min-h-[48px] w-full rounded-xl border border-kasflow-border bg-white px-3 text-sm"
          >
            {scopedCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <Button type="submit" size="lg" fullWidth disabled={submitting}>
          {submitting ? 'Menyimpan...' : 'Simpan Tagihan Rutin'}
        </Button>
      </form>
    </Modal>
  );
}
