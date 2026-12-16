import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { BudgetPeriod, CreateBudgetInput } from '@/core/types/budget';
import type { Category } from '@/core/types/category';
import type { Scope } from '@/core/types/common';
import { getCurrentMonthYear } from '@/core/utils/date';
import { Button } from '@/shared/components/ui/Button';
import { Modal } from '@/shared/components/ui/Modal';

interface BudgetFormModalProps {
  open: boolean;
  categories: Category[];
  defaultScope?: Scope;
  onClose: () => void;
  onSave: (input: CreateBudgetInput) => Promise<void>;
}

const PERIOD_OPTIONS: { value: BudgetPeriod; label: string }[] = [
  { value: 'daily', label: 'Harian' },
  { value: 'weekly', label: 'Mingguan' },
  { value: 'monthly', label: 'Bulanan' },
  { value: 'yearly', label: 'Tahunan' },
];

export function BudgetFormModal({
  open,
  categories,
  defaultScope = 'personal',
  onClose,
  onSave,
}: BudgetFormModalProps) {
  const [scope, setScope] = useState<Scope>(defaultScope);
  const [period, setPeriod] = useState<BudgetPeriod>('monthly');
  const [categoryId, setCategoryId] = useState<string>('');
  const [limitStr, setLimitStr] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setScope(defaultScope);
    setPeriod('monthly');
    setCategoryId('');
    setLimitStr('');
  }, [open, defaultScope]);

  const expenseCategories = useMemo(
    () =>
      categories.filter(
        (c) => c.type === 'expense' && (c.scope === 'both' || c.scope === scope)
      ),
    [categories, scope]
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const amountLimit = Number(limitStr.replace(/[^\d]/g, ''));
    if (!amountLimit || amountLimit <= 0) {
      setError('Batas limit harus lebih dari 0.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        scope,
        period,
        category_id: categoryId || null,
        amount_limit: amountLimit,
        month_year: getCurrentMonthYear(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan limit budget.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Atur Limit Budget">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && (
          <div className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-kasflow-danger">
            {error}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-kasflow-muted">Scope</label>
          <div className="grid grid-cols-2 gap-2">
            {(['personal', 'business'] as Scope[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setScope(s);
                  setCategoryId('');
                }}
                className={`min-h-[48px] rounded-xl border text-sm font-semibold ${
                  scope === s
                    ? 'border-kasflow-navy bg-kasflow-navy text-white'
                    : 'border-kasflow-border bg-kasflow-surface text-kasflow-muted'
                }`}
              >
                {s === 'personal' ? 'Pribadi' : 'Usaha'}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-kasflow-muted">Periode</label>
          <div className="grid grid-cols-2 gap-2">
            {PERIOD_OPTIONS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setPeriod(p.value)}
                className={`min-h-[44px] rounded-xl border text-xs font-semibold ${
                  period === p.value
                    ? 'border-kasflow-accent bg-kasflow-badgeBg text-kasflow-badgeText'
                    : 'border-kasflow-border bg-white text-kasflow-muted'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-kasflow-muted">
            Kategori Pengeluaran
          </label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="min-h-[48px] w-full rounded-xl border border-kasflow-border bg-white px-3 text-sm text-kasflow-navy"
          >
            <option value="">Limit Global (Semua Pengeluaran)</option>
            {expenseCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-kasflow-muted">
            Batas Nominal (Rp)
          </label>
          <input
            type="number"
            inputMode="numeric"
            value={limitStr}
            onChange={(e) => setLimitStr(e.target.value)}
            placeholder="Contoh: 1500000"
            className="min-h-[48px] w-full rounded-xl border border-kasflow-border bg-white px-3.5 text-base font-bold tabular-nums text-kasflow-navy"
            required
          />
        </div>

        <Button type="submit" size="lg" fullWidth disabled={submitting}>
          {submitting ? 'Menyimpan...' : 'Simpan Limit Budget'}
        </Button>
      </form>
    </Modal>
  );
}
