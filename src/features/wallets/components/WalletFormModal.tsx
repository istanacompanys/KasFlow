import { useEffect, useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import type { Scope } from '@/core/types/common';
import type { CreateWalletInput, UpdateWalletInput, Wallet, WalletType } from '@/core/types/wallet';
import { Button } from '@/shared/components/ui/Button';
import { Modal } from '@/shared/components/ui/Modal';

interface WalletFormModalProps {
  open: boolean;
  editingWallet: Wallet | null;
  defaultScope?: Scope;
  onClose: () => void;
  onSave: (data: CreateWalletInput, editingId?: string, patch?: UpdateWalletInput) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

const WALLET_TYPES: { value: WalletType; label: string }[] = [
  { value: 'cash', label: 'Tunai' },
  { value: 'bank', label: 'Bank' },
  { value: 'ewallet', label: 'E-Wallet' },
  { value: 'credit_card', label: 'Kartu Kredit' },
];

export function WalletFormModal({
  open,
  editingWallet,
  defaultScope = 'personal',
  onClose,
  onSave,
  onDelete,
}: WalletFormModalProps) {
  const [name, setName] = useState('');
  const [scope, setScope] = useState<Scope>(defaultScope);
  const [type, setType] = useState<WalletType>('cash');
  const [balanceStr, setBalanceStr] = useState('0');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingWallet) {
      setName(editingWallet.name);
      setScope(editingWallet.scope);
      setType(editingWallet.type);
      setBalanceStr(String(editingWallet.balance));
    } else {
      setName('');
      setScope(defaultScope);
      setType('cash');
      setBalanceStr('0');
    }
  }, [open, editingWallet, defaultScope]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsedBalance = Number(balanceStr.replace(/[^\d-]/g, '')) || 0;

    setSubmitting(true);
    try {
      if (editingWallet) {
        await onSave(
          { name, scope, type, balance: parsedBalance },
          editingWallet.id,
          { name, scope, type, balance: parsedBalance }
        );
      } else {
        await onSave({ name, scope, type, balance: parsedBalance });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan dompet.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!editingWallet || !onDelete) return;
    setError(null);
    setSubmitting(true);
    try {
      await onDelete(editingWallet.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus dompet.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingWallet ? 'Edit Dompet' : 'Tambah Dompet Baru'}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && (
          <div className="rounded-xl bg-red-50 px-3 py-2.5 text-xs font-medium text-kasflow-danger">
            {error}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-kasflow-muted">
            Nama Dompet
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Mis. Tunai, BCA, DANA, Kas Toko"
            className="min-h-[48px] w-full rounded-xl border border-kasflow-border bg-white px-3.5 text-sm text-kasflow-navy focus:border-kasflow-accent focus:outline-none"
            required
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-kasflow-muted">
            Scope Keuangan
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(['personal', 'business'] as Scope[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setScope(s)}
                className={`min-h-[48px] rounded-xl border text-sm font-semibold transition-colors ${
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
          <label className="mb-1.5 block text-xs font-semibold text-kasflow-muted">
            Jenis Dompet
          </label>
          <div className="grid grid-cols-2 gap-2">
            {WALLET_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setType(t.value)}
                className={`min-h-[48px] rounded-xl border text-sm font-semibold transition-colors ${
                  type === t.value
                    ? 'border-kasflow-accent bg-kasflow-badgeBg text-kasflow-badgeText'
                    : 'border-kasflow-border bg-white text-kasflow-muted'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-kasflow-muted">
            {type === 'credit_card' ? 'Tagihan Berjalan Saat Ini (Rp)' : 'Saldo Saat Ini (Rp)'}
          </label>
          <input
            type="number"
            inputMode="numeric"
            value={balanceStr}
            onChange={(e) => setBalanceStr(e.target.value)}
            className="min-h-[48px] w-full rounded-xl border border-kasflow-border bg-white px-3.5 text-sm font-semibold tabular-nums text-kasflow-navy focus:border-kasflow-accent focus:outline-none"
          />
        </div>

        <div className="mt-2 flex flex-col gap-2">
          <Button type="submit" size="lg" fullWidth disabled={submitting}>
            {submitting ? 'Menyimpan...' : editingWallet ? 'Simpan Perubahan' : 'Simpan Dompet'}
          </Button>
          {editingWallet && onDelete && (
            <Button
              type="button"
              variant="ghost"
              fullWidth
              disabled={submitting}
              onClick={handleDelete}
              className="text-kasflow-danger hover:bg-red-50"
            >
              <Trash2 size={16} />
              <span>Hapus Dompet</span>
            </Button>
          )}
        </div>
      </form>
    </Modal>
  );
}
