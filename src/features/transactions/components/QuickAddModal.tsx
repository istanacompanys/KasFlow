import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Calculator, Delete, Plus, Trash2 } from 'lucide-react';
import type { Category, CreateCategoryInput } from '@/core/types/category';
import type {
  CreateTransactionInput,
  TransactionType,
  TransactionWithDetails,
} from '@/core/types/transaction';
import type { Wallet } from '@/core/types/wallet';
import { evaluateArithmeticExpression, formatRupiah } from '@/core/utils/currency';
import { toLocalDateString } from '@/core/utils/date';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Modal } from '@/shared/components/ui/Modal';

interface QuickAddModalProps {
  open: boolean;
  wallets: Wallet[];
  categories: Category[];
  editingTx: TransactionWithDetails | null;
  onClose: () => void;
  onSave: (input: CreateTransactionInput, editingId?: string) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  onCreateCategory: (input: CreateCategoryInput) => Promise<Category>;
}

const KEYPAD_KEYS = [
  '7', '8', '9', '÷',
  '4', '5', '6', '×',
  '1', '2', '3', '-',
  '0', '000', '=', '+',
];

export function QuickAddModal({
  open,
  wallets,
  categories,
  editingTx,
  onClose,
  onSave,
  onDelete,
  onCreateCategory,
}: QuickAddModalProps) {
  const [type, setType] = useState<TransactionType>('expense');
  const [expr, setExpr] = useState('');
  const [showKeypad, setShowKeypad] = useState(true);
  const [walletId, setWalletId] = useState('');
  const [toWalletId, setToWalletId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState(toLocalDateString());
  const [note, setNote] = useState('');
  const [newCatOpen, setNewCatOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setNewCatOpen(false);
    setNewCatName('');

    if (editingTx) {
      setType(editingTx.type);
      setExpr(String(editingTx.amount));
      setShowKeypad(false);
      setWalletId(editingTx.wallet_id);
      setToWalletId(editingTx.to_wallet_id ?? wallets[1]?.id ?? wallets[0]?.id ?? '');
      setCategoryId(editingTx.category_id ?? '');
      setDate(editingTx.date.slice(0, 10));
      setNote(editingTx.note ?? '');
    } else {
      setType('expense');
      setExpr('');
      setShowKeypad(true);
      setWalletId(wallets[0]?.id ?? '');
      setToWalletId(wallets[1]?.id ?? wallets[0]?.id ?? '');
      setCategoryId('');
      setDate(toLocalDateString());
      setNote('');
    }
  }, [open, editingTx, wallets]);

  const selectedWallet = useMemo(
    () => wallets.find((w) => w.id === walletId),
    [wallets, walletId]
  );

  const toWallet = useMemo(
    () => wallets.find((w) => w.id === toWalletId),
    [wallets, toWalletId]
  );

  const filteredCategories = useMemo(() => {
    if (type === 'transfer') return [];
    return categories.filter((c) => {
      if (c.type !== type) return false;
      if (selectedWallet && c.scope !== 'both' && c.scope !== selectedWallet.scope) {
        return false;
      }
      return true;
    });
  }, [categories, type, selectedWallet]);

  useEffect(() => {
    if (type === 'transfer') return;
    if (filteredCategories.length > 0 && !filteredCategories.some((c) => c.id === categoryId)) {
      setCategoryId(filteredCategories[0].id);
    }
  }, [type, filteredCategories, categoryId]);

  const evaluatedAmount = useMemo(() => evaluateArithmeticExpression(expr), [expr]);

  const crossScopeTag = useMemo(() => {
    if (type !== 'transfer' || !selectedWallet || !toWallet) return null;
    if (selectedWallet.scope === toWallet.scope) return null;
    return selectedWallet.scope === 'business' && toWallet.scope === 'personal'
      ? 'prive'
      : 'setor_modal';
  }, [type, selectedWallet, toWallet]);

  const handleKeypadPress = (key: string) => {
    if (key === '=') {
      if (evaluatedAmount !== null) {
        setExpr(String(evaluatedAmount));
      }
      return;
    }
    setExpr((prev) => `${prev}${key}`);
  };

  const handleAddCustomCategory = async () => {
    if (!newCatName.trim() || type === 'transfer') return;
    try {
      const created = await onCreateCategory({
        name: newCatName.trim(),
        scope: selectedWallet?.scope ?? 'personal',
        type,
      });
      setCategoryId(created.id);
      setNewCatName('');
      setNewCatOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat kategori.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const finalAmount = evaluatedAmount ?? 0;
    if (finalAmount <= 0) {
      setError('Nominal harus lebih dari 0.');
      return;
    }

    setSubmitting(true);
    try {
      const timeSuffix = editingTx?.date.includes('T')
        ? editingTx.date.slice(10)
        : `T${new Date().toTimeString().slice(0, 8)}`;

      await onSave(
        {
          type,
          wallet_id: walletId,
          to_wallet_id: type === 'transfer' ? toWalletId : null,
          category_id: type === 'transfer' ? null : categoryId,
          amount: finalAmount,
          date: `${date}${timeSuffix}`,
          note: note.trim() || null,
        },
        editingTx?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan transaksi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!editingTx || !onDelete) return;
    setSubmitting(true);
    try {
      await onDelete(editingTx.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus transaksi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTx ? 'Edit Transaksi' : 'Catat Cepat'}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
        {error && (
          <div className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-kasflow-danger">
            {error}
          </div>
        )}

        <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-kasflow-surface p-1">
          {(
            [
              { value: 'expense', label: 'Pengeluaran' },
              { value: 'income', label: 'Pemasukan' },
              { value: 'transfer', label: 'Transfer' },
            ] as { value: TransactionType; label: string }[]
          ).map((t) => {
            const active = type === t.value;
            const activeColor =
              t.value === 'expense'
                ? 'bg-kasflow-danger text-white'
                : t.value === 'income'
                  ? 'bg-kasflow-emerald text-white'
                  : 'bg-kasflow-accent text-white';

            return (
              <button
                key={t.value}
                type="button"
                onClick={() => setType(t.value)}
                className={`min-h-[44px] rounded-xl text-xs font-bold transition-colors ${
                  active ? activeColor : 'text-kasflow-muted'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="rounded-card border border-kasflow-border bg-kasflow-surface p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-kasflow-muted">Nominal (Kalkulator)</span>
            <button
              type="button"
              onClick={() => setShowKeypad((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-kasflow-accent"
            >
              <Calculator size={14} />
              <span>{showKeypad ? 'Tutup Keypad' : 'Buka Keypad'}</span>
            </button>
          </div>

          <div className="mt-1 flex items-center gap-2">
            <input
              type="text"
              value={expr}
              onChange={(e) => setExpr(e.target.value)}
              placeholder="Contoh: 15000+5000"
              className="w-full bg-transparent text-2xl font-bold tabular-nums text-kasflow-navy focus:outline-none"
            />
            {expr && (
              <button
                type="button"
                onClick={() => setExpr((prev) => prev.slice(0, -1))}
                aria-label="Hapus digit"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-kasflow-muted hover:bg-slate-200"
              >
                <Delete size={18} />
              </button>
            )}
          </div>

          <p className="mt-1 text-xs font-semibold tabular-nums text-kasflow-emeraldText">
            {evaluatedAmount !== null ? `= ${formatRupiah(evaluatedAmount)}` : 'Rp 0'}
          </p>

          {showKeypad && (
            <div className="mt-3 grid grid-cols-4 gap-1.5">
              {KEYPAD_KEYS.map((k) => {
                const isOp = ['÷', '×', '-', '+', '='].includes(k);
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => handleKeypadPress(k)}
                    className={`min-h-[48px] rounded-xl text-base font-bold transition-colors active:scale-95 ${
                      k === '='
                        ? 'bg-kasflow-accent text-white'
                        : isOp
                          ? 'bg-kasflow-badgeBg text-kasflow-badgeText'
                          : 'bg-white text-kasflow-navy border border-kasflow-border'
                    }`}
                  >
                    {k}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className={type === 'transfer' ? 'grid grid-cols-2 gap-2' : ''}>
          <div>
            <label className="mb-1 block text-xs font-semibold text-kasflow-muted">
              {type === 'transfer' ? 'Dari Dompet' : 'Dompet'}
            </label>
            <select
              value={walletId}
              onChange={(e) => setWalletId(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-kasflow-border bg-white px-3 text-sm text-kasflow-navy"
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.scope === 'business' ? 'Usaha' : 'Pribadi'})
                </option>
              ))}
            </select>
          </div>

          {type === 'transfer' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-kasflow-muted">
                Ke Dompet
              </label>
              <select
                value={toWalletId}
                onChange={(e) => setToWalletId(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-kasflow-border bg-white px-3 text-sm text-kasflow-navy"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.scope === 'business' ? 'Usaha' : 'Pribadi'})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {crossScopeTag && (
          <div className="flex items-center justify-between rounded-xl bg-kasflow-surface px-3 py-2">
            <span className="text-xs text-kasflow-muted">Kategori Lintas Scope:</span>
            <Badge variant={crossScopeTag === 'prive' ? 'warning' : 'emerald'}>
              {crossScopeTag === 'prive' ? 'Prive (Usaha → Pribadi)' : 'Setor Modal (Pribadi → Usaha)'}
            </Badge>
          </div>
        )}

        {type !== 'transfer' && (
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold text-kasflow-muted">Kategori</label>
              <button
                type="button"
                onClick={() => setNewCatOpen((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-kasflow-accent"
              >
                <Plus size={14} />
                <span>Kategori Kustom</span>
              </button>
            </div>

            {newCatOpen && (
              <div className="mb-2 flex gap-2">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Nama kategori baru..."
                  className="min-h-[44px] flex-1 rounded-xl border border-kasflow-border px-3 text-sm"
                />
                <Button type="button" onClick={handleAddCustomCategory}>
                  Tambah
                </Button>
              </div>
            )}

            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-kasflow-border bg-white px-3 text-sm text-kasflow-navy"
            >
              {filteredCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-kasflow-muted">Tanggal</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-kasflow-border bg-white px-3 text-sm text-kasflow-navy"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-kasflow-muted">Catatan</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Opsional..."
              className="min-h-[48px] w-full rounded-xl border border-kasflow-border bg-white px-3 text-sm text-kasflow-navy"
            />
          </div>
        </div>

        <div className="mt-1 flex flex-col gap-2">
          <Button type="submit" size="lg" fullWidth disabled={submitting}>
            {submitting ? 'Menyimpan...' : editingTx ? 'Simpan Perubahan' : 'Simpan Transaksi'}
          </Button>
          {editingTx && onDelete && (
            <Button
              type="button"
              variant="ghost"
              fullWidth
              disabled={submitting}
              onClick={handleDelete}
              className="text-kasflow-danger hover:bg-red-50"
            >
              <Trash2 size={16} />
              <span>Hapus Transaksi</span>
            </Button>
          )}
        </div>
      </form>
    </Modal>
  );
}
