import { useEffect, useState, type FormEvent } from 'react';
import type { Scope } from '@/core/types/common';
import type { CreateDebtInput, DebtType } from '@/core/types/debt';
import { Button } from '@/shared/components/ui/Button';
import { Modal } from '@/shared/components/ui/Modal';

interface DebtModalProps {
  open: boolean;
  defaultScope?: Scope;
  defaultType?: DebtType;
  onClose: () => void;
  onSave: (input: CreateDebtInput) => Promise<void>;
}

export function DebtModal({
  open,
  defaultScope = 'personal',
  defaultType = 'debt',
  onClose,
  onSave,
}: DebtModalProps) {
  const [scope, setScope] = useState<Scope>(defaultScope);
  const [type, setType] = useState<DebtType>(defaultType);
  const [personName, setPersonName] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setScope(defaultScope);
    setType(defaultType);
    setPersonName('');
    setAmountStr('');
    setDueDate('');
    setNote('');
  }, [open, defaultScope, defaultType]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const totalAmount = Number(amountStr.replace(/[^\d]/g, ''));
    if (!totalAmount || totalAmount <= 0) {
      setError('Nominal pokok harus lebih dari 0.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        scope,
        type,
        person_name: personName,
        total_amount: totalAmount,
        due_date: dueDate || null,
        note: note.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan data.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Catat Utang / Piutang">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        {error && (
          <div className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-kasflow-danger">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setType('debt')}
            className={`min-h-[44px] rounded-xl border text-xs font-bold ${
              type === 'debt'
                ? 'border-kasflow-danger bg-red-50 text-kasflow-danger'
                : 'border-kasflow-border bg-white text-kasflow-muted'
            }`}
          >
            Utang Kita
          </button>
          <button
            type="button"
            onClick={() => setType('receivable')}
            className={`min-h-[44px] rounded-xl border text-xs font-bold ${
              type === 'receivable'
                ? 'border-kasflow-emerald bg-emerald-50 text-kasflow-emeraldText'
                : 'border-kasflow-border bg-white text-kasflow-muted'
            }`}
          >
            Piutang (Orang Lain)
          </button>
        </div>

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
            Nama Pihak Terkait
          </label>
          <input
            type="text"
            value={personName}
            onChange={(e) => setPersonName(e.target.value)}
            placeholder="Mis. Budi, Supplier Kain"
            className="min-h-[48px] w-full rounded-xl border border-kasflow-border px-3.5 text-sm"
            required
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-kasflow-muted">
            Total Nominal Pokok (Rp)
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

        <div>
          <label className="mb-1 block text-xs font-semibold text-kasflow-muted">
            Jatuh Tempo (Opsional)
          </label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="min-h-[48px] w-full rounded-xl border border-kasflow-border px-3.5 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-kasflow-muted">
            Catatan (Opsional)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Keterangan tambahan..."
            className="min-h-[48px] w-full rounded-xl border border-kasflow-border px-3.5 text-sm"
          />
        </div>

        <Button type="submit" size="lg" fullWidth disabled={submitting}>
          {submitting ? 'Menyimpan...' : 'Simpan Catatan'}
        </Button>
      </form>
    </Modal>
  );
}
