import { useEffect, useState, type FormEvent } from 'react';
import type { Scope } from '@/core/types/common';
import type { CreateGoalInput } from '@/core/types/debt';
import { Button } from '@/shared/components/ui/Button';
import { Modal } from '@/shared/components/ui/Modal';

interface GoalFormModalProps {
  open: boolean;
  defaultScope?: Scope;
  onClose: () => void;
  onSave: (input: CreateGoalInput) => Promise<void>;
}

export function GoalFormModal({
  open,
  defaultScope = 'personal',
  onClose,
  onSave,
}: GoalFormModalProps) {
  const [scope, setScope] = useState<Scope>(defaultScope);
  const [name, setName] = useState('');
  const [targetStr, setTargetStr] = useState('');
  const [currentStr, setCurrentStr] = useState('0');
  const [deadline, setDeadline] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setScope(defaultScope);
    setName('');
    setTargetStr('');
    setCurrentStr('0');
    setDeadline('');
  }, [open, defaultScope]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const targetAmount = Number(targetStr.replace(/[^\d]/g, ''));
    const currentAmount = Number(currentStr.replace(/[^\d]/g, '')) || 0;

    if (!targetAmount || targetAmount <= 0) {
      setError('Target dana harus lebih dari 0.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        scope,
        name,
        target_amount: targetAmount,
        current_amount: currentAmount,
        deadline: deadline || null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan target tabungan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Tambah Target Tabungan">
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
            Nama Target / Impian
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Mis. Dana Darurat, Beli Laptop, Modal Cabang"
            className="min-h-[48px] w-full rounded-xl border border-kasflow-border px-3.5 text-sm"
            required
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-kasflow-muted">
            Target Dana (Rp)
          </label>
          <input
            type="number"
            inputMode="numeric"
            value={targetStr}
            onChange={(e) => setTargetStr(e.target.value)}
            placeholder="10000000"
            className="min-h-[48px] w-full rounded-xl border border-kasflow-border px-3.5 text-base font-bold tabular-nums"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-kasflow-muted">
              Dana Terkumpul Awal
            </label>
            <input
              type="number"
              inputMode="numeric"
              value={currentStr}
              onChange={(e) => setCurrentStr(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-kasflow-border px-3 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-kasflow-muted">
              Batas Waktu (Opsional)
            </label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-kasflow-border px-3 text-sm"
            />
          </div>
        </div>

        <Button type="submit" size="lg" fullWidth disabled={submitting}>
          {submitting ? 'Menyimpan...' : 'Simpan Target'}
        </Button>
      </form>
    </Modal>
  );
}
