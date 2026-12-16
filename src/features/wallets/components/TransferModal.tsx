import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import type { Wallet } from '@/core/types/wallet';
import { toLocalDateString } from '@/core/utils/date';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Modal } from '@/shared/components/ui/Modal';

interface TransferModalProps {
  open: boolean;
  wallets: Wallet[];
  onClose: () => void;
  onSubmit: (payload: {
    wallet_id: string;
    to_wallet_id: string;
    amount: number;
    date: string;
    note?: string;
  }) => Promise<void>;
}

export function TransferModal({ open, wallets, onClose, onSubmit }: TransferModalProps) {
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [date, setDate] = useState(toLocalDateString());
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setFromId(wallets[0]?.id ?? '');
    setToId(wallets[1]?.id ?? wallets[0]?.id ?? '');
    setAmountStr('');
    setDate(toLocalDateString());
    setNote('');
  }, [open, wallets]);

  const fromWallet = useMemo(() => wallets.find((w) => w.id === fromId), [wallets, fromId]);
  const toWallet = useMemo(() => wallets.find((w) => w.id === toId), [wallets, toId]);

  const crossScopeType = useMemo(() => {
    if (!fromWallet || !toWallet || fromWallet.scope === toWallet.scope) return null;
    if (fromWallet.scope === 'business' && toWallet.scope === 'personal') return 'prive';
    return 'setor_modal';
  }, [fromWallet, toWallet]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const amount = Number(amountStr.replace(/[^\d]/g, ''));
    if (!amount || amount <= 0) {
      setError('Nominal transfer harus lebih dari 0.');
      return;
    }
    if (!fromId || !toId || fromId === toId) {
      setError('Pilih dompet asal dan tujuan yang berbeda.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        wallet_id: fromId,
        to_wallet_id: toId,
        amount,
        date: `${date}T12:00:00`,
        note: note.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mencatat transfer.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Transfer Antar Dompet">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && (
          <div className="rounded-xl bg-red-50 px-3 py-2.5 text-xs font-medium text-kasflow-danger">
            {error}
          </div>
        )}

        {crossScopeType && (
          <div className="flex items-center justify-between rounded-xl border border-kasflow-border bg-kasflow-surface px-3 py-2.5">
            <span className="text-xs font-medium text-kasflow-muted">Mutasi Lintas Scope:</span>
            <Badge variant={crossScopeType === 'prive' ? 'warning' : 'emerald'}>
              {crossScopeType === 'prive'
                ? 'Prive (Usaha → Pribadi)'
                : 'Setor Modal (Pribadi → Usaha)'}
            </Badge>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-kasflow-muted">
            Dari Dompet
          </label>
          <select
            value={fromId}
            onChange={(e) => setFromId(e.target.value)}
            className="min-h-[48px] w-full rounded-xl border border-kasflow-border bg-white px-3 text-sm text-kasflow-navy focus:border-kasflow-accent focus:outline-none"
          >
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({w.scope === 'business' ? 'Usaha' : 'Pribadi'})
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-center text-kasflow-muted">
          <ArrowRight size={18} className="rotate-90" />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-kasflow-muted">
            Ke Dompet
          </label>
          <select
            value={toId}
            onChange={(e) => setToId(e.target.value)}
            className="min-h-[48px] w-full rounded-xl border border-kasflow-border bg-white px-3 text-sm text-kasflow-navy focus:border-kasflow-accent focus:outline-none"
          >
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} ({w.scope === 'business' ? 'Usaha' : 'Pribadi'})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-kasflow-muted">
            Nominal Transfer (Rp)
          </label>
          <input
            type="number"
            inputMode="numeric"
            value={amountStr}
            onChange={(e) => setAmountStr(e.target.value)}
            placeholder="0"
            className="min-h-[48px] w-full rounded-xl border border-kasflow-border bg-white px-3.5 text-base font-bold tabular-nums text-kasflow-navy focus:border-kasflow-accent focus:outline-none"
            required
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-kasflow-muted">Tanggal</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="min-h-[48px] w-full rounded-xl border border-kasflow-border bg-white px-3.5 text-sm text-kasflow-navy focus:border-kasflow-accent focus:outline-none"
            required
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-kasflow-muted">
            Catatan (Opsional)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Mis. Tarik modal atau setor kas"
            className="min-h-[48px] w-full rounded-xl border border-kasflow-border bg-white px-3.5 text-sm text-kasflow-navy focus:border-kasflow-accent focus:outline-none"
          />
        </div>

        <Button type="submit" size="lg" fullWidth disabled={submitting || wallets.length < 2}>
          {submitting ? 'Memproses...' : 'Simpan Transfer'}
        </Button>
      </form>
    </Modal>
  );
}
