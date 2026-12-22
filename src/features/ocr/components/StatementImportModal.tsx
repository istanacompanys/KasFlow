import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { CheckSquare, FileUp, Square } from 'lucide-react';
import type { Category } from '@/core/types/category';
import type { Wallet } from '@/core/types/wallet';
import { formatRupiah } from '@/core/utils/currency';
import { formatDateShort } from '@/core/utils/date';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Modal } from '@/shared/components/ui/Modal';
import { useToast } from '@/shared/hooks/useToast';
import { importStatementRows, pickDefaultCategories } from '../services/importStatement';
import { parseStatementCsv, type ParsedStatementRow } from '../services/parseStatementCsv';

interface StatementImportModalProps {
  open: boolean;
  wallets: Wallet[];
  categories: Category[];
  onClose: () => void;
  onImported: () => void;
}

export function StatementImportModal({
  open,
  wallets,
  categories,
  onClose,
  onImported,
}: StatementImportModalProps) {
  const { showToast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [walletId, setWalletId] = useState('');
  const [incomeCategoryId, setIncomeCategoryId] = useState('');
  const [expenseCategoryId, setExpenseCategoryId] = useState('');
  const [rows, setRows] = useState<ParsedStatementRow[]>([]);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedWallet = useMemo(
    () => wallets.find((w) => w.id === walletId),
    [wallets, walletId]
  );

  useEffect(() => {
    if (!open) return;
    setError(null);
    setRows([]);
    setFileName('');
    const firstWallet = wallets[0];
    if (firstWallet) {
      setWalletId(firstWallet.id);
      const defaults = pickDefaultCategories(categories, firstWallet.scope);
      setIncomeCategoryId(defaults.incomeId);
      setExpenseCategoryId(defaults.expenseId);
    }
  }, [open, wallets, categories]);

  useEffect(() => {
    if (!selectedWallet) return;
    const defaults = pickDefaultCategories(categories, selectedWallet.scope);
    if (!incomeCategoryId) setIncomeCategoryId(defaults.incomeId);
    if (!expenseCategoryId) setExpenseCategoryId(defaults.expenseId);
  }, [selectedWallet, categories, incomeCategoryId, expenseCategoryId]);

  const incomeCategories = useMemo(
    () => categories.filter((c) => c.type === 'income'),
    [categories]
  );
  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'expense'),
    [categories]
  );

  const selectedCount = useMemo(() => rows.filter((r) => r.selected).length, [rows]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const text = await file.text();
      const parsed = parseStatementCsv(text);
      setRows(parsed);
      setFileName(file.name);
    } catch (err) {
      setRows([]);
      setFileName('');
      setError(err instanceof Error ? err.message : 'Gagal membaca file CSV.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const toggleRow = (id: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, selected: !r.selected } : r)));
  };

  const toggleAll = () => {
    const allSelected = rows.every((r) => r.selected);
    setRows((prev) => prev.map((r) => ({ ...r, selected: !allSelected })));
  };

  const handleImport = async () => {
    if (!walletId) {
      setError('Pilih dompet tujuan terlebih dahulu.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const result = await importStatementRows({
        walletId,
        incomeCategoryId,
        expenseCategoryId,
        rows,
      });
      showToast(`${result.importedCount} transaksi berhasil diimpor.`, 'success');
      onImported();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengimpor mutasi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Impor E-Statement (CSV)">
      <div className="flex flex-col gap-3.5">
        {error && (
          <div className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-kasflow-danger">
            {error}
          </div>
        )}

        <p className="text-xs text-kasflow-muted">
          Upload file mutasi `.csv` manual dari m-banking/e-wallet. Tidak meminta login atau PIN bank.
        </p>

        <div>
          <label className="mb-1 block text-xs font-semibold text-kasflow-muted">
            Dompet Tujuan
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

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-kasflow-muted">
              Kategori Masuk
            </label>
            <select
              value={incomeCategoryId}
              onChange={(e) => setIncomeCategoryId(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-kasflow-border bg-white px-2.5 text-xs text-kasflow-navy"
            >
              {incomeCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-kasflow-muted">
              Kategori Keluar
            </label>
            <select
              value={expenseCategoryId}
              onChange={(e) => setExpenseCategoryId(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-kasflow-border bg-white px-2.5 text-xs text-kasflow-navy"
            >
              {expenseCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <Button
          type="button"
          variant="secondary"
          fullWidth
          onClick={() => fileRef.current?.click()}
        >
          <FileUp size={16} />
          <span>{fileName ? `Ganti File (${fileName})` : 'Pilih File CSV E-Statement'}</span>
        </Button>

        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          onChange={handleFileChange}
          className="hidden"
        />

        {rows.length > 0 && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-kasflow-navy">
                Preview: {selectedCount} / {rows.length} dipilih
              </span>
              <button
                type="button"
                onClick={toggleAll}
                className="font-semibold text-kasflow-accent"
              >
                {rows.every((r) => r.selected) ? 'Batal Semua' : 'Pilih Semua'}
              </button>
            </div>

            <div className="flex max-h-56 flex-col gap-1.5 overflow-y-auto pr-0.5">
              {rows.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => toggleRow(row.id)}
                  className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-left transition-colors ${
                    row.selected
                      ? 'border-kasflow-accent/40 bg-kasflow-badgeBg/30'
                      : 'border-kasflow-border bg-white opacity-60'
                  }`}
                >
                  <div className="mt-0.5 shrink-0 text-kasflow-accent">
                    {row.selected ? <CheckSquare size={16} /> : <Square size={16} />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-kasflow-navy">
                      {row.description}
                    </p>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <span className="text-[11px] text-kasflow-muted">
                        {formatDateShort(row.date)}
                      </span>
                      <Badge variant={row.type === 'income' ? 'emerald' : 'danger'}>
                        {row.type === 'income' ? 'Masuk' : 'Keluar'}
                      </Badge>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-xs font-bold tabular-nums ${
                      row.type === 'income' ? 'text-kasflow-emeraldText' : 'text-kasflow-danger'
                    }`}
                  >
                    {row.type === 'income' ? '+' : '-'}
                    {formatRupiah(row.amount)}
                  </span>
                </button>
              ))}
            </div>

            <Button
              type="button"
              size="lg"
              fullWidth
              disabled={submitting || selectedCount === 0}
              onClick={() => void handleImport()}
            >
              {submitting ? 'Mengimpor...' : `Impor ${selectedCount} Transaksi`}
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
}
