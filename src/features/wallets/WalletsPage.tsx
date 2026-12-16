import { useState } from 'react';
import { ArrowLeftRight, CreditCard, Plus, Wallet as WalletIcon } from 'lucide-react';
import type { CreateWalletInput, UpdateWalletInput, Wallet } from '@/core/types/wallet';
import { formatRupiah } from '@/core/utils/currency';
import { createTransaction } from '@/features/transactions/services/transactionRepo';
import { ScopeToggle } from '@/shared/components/layout/ScopeToggle';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { useScope } from '@/shared/hooks/useScope';
import { useToast } from '@/shared/hooks/useToast';
import { TransferModal } from './components/TransferModal';
import { WalletCard } from './components/WalletCard';
import { WalletFormModal } from './components/WalletFormModal';
import { useWallets } from './hooks/useWallets';

interface WalletsPageProps {
  onDataChanged?: () => void;
}

export function WalletsPage({ onDataChanged }: WalletsPageProps) {
  const { scopeFilter } = useScope();
  const { showToast } = useToast();
  const {
    allWallets,
    summary,
    loading,
    refresh,
    createWallet,
    updateWallet,
    deleteWallet,
  } = useWallets();

  const [formOpen, setFormOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [transferOpen, setTransferOpen] = useState(false);

  const handleSaveWallet = async (
    data: CreateWalletInput,
    editingId?: string,
    patch?: UpdateWalletInput
  ) => {
    if (editingId && patch) {
      await updateWallet(editingId, patch);
      showToast('Dompet berhasil diperbarui.', 'success');
    } else {
      await createWallet(data);
      showToast('Dompet baru ditambahkan.', 'success');
    }
    onDataChanged?.();
  };

  const handleDeleteWallet = async (id: string) => {
    await deleteWallet(id);
    showToast('Dompet dihapus.', 'info');
    onDataChanged?.();
  };

  const handleTransfer = async (payload: {
    wallet_id: string;
    to_wallet_id: string;
    amount: number;
    date: string;
    note?: string;
  }) => {
    await createTransaction({
      type: 'transfer',
      wallet_id: payload.wallet_id,
      to_wallet_id: payload.to_wallet_id,
      amount: payload.amount,
      date: payload.date,
      note: payload.note ?? null,
    });
    await refresh();
    showToast('Transfer antar dompet berhasil dicatat.', 'success');
    onDataChanged?.();
  };

  return (
    <div className="flex flex-col gap-3">
      <ScopeToggle />

      <Card variant="navy" className="flex flex-col gap-3">
        <div>
          <p className="text-xs font-medium text-slate-300">
            Total Kas Tersedia (Tunai, Bank, E-Wallet)
          </p>
          <p className="mt-1 text-[32px] font-bold leading-tight tabular-nums text-white">
            {formatRupiah(summary.totalAvailableCash)}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <Button
            type="button"
            onClick={() => {
              setEditingWallet(null);
              setFormOpen(true);
            }}
            className="bg-kasflow-accent text-white"
          >
            <Plus size={18} />
            <span>Tambah Dompet</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => setTransferOpen(true)}
            disabled={allWallets.length < 2}
            className="bg-kasflow-slate text-white border-slate-600 hover:bg-slate-700"
          >
            <ArrowLeftRight size={18} />
            <span>Transfer</span>
          </Button>
        </div>
      </Card>

      {summary.creditCardWallets.length > 0 && (
        <Card className="border-red-200 bg-red-50/60">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CreditCard size={18} className="text-kasflow-danger" />
              <span className="text-xs font-semibold text-kasflow-navy">
                Total Kewajiban Kartu Kredit
              </span>
            </div>
            <span className="text-sm font-bold tabular-nums text-kasflow-danger">
              {formatRupiah(summary.totalCreditCardLiability)}
            </span>
          </div>
        </Card>
      )}

      <div className="flex flex-col gap-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-kasflow-muted">
          Dompet Likuid ({summary.liquidWallets.length})
        </h2>
        {loading ? (
          <Card>
            <p className="text-sm text-kasflow-muted">Memuat daftar dompet...</p>
          </Card>
        ) : summary.liquidWallets.length === 0 ? (
          <EmptyState
            icon={<WalletIcon size={22} />}
            title="Belum ada dompet likuid"
            description="Tambahkan dompet tunai, rekening bank, atau e-wallet."
          />
        ) : (
          summary.liquidWallets.map((wallet) => (
            <WalletCard
              key={wallet.id}
              wallet={wallet}
              onClick={(w) => {
                setEditingWallet(w);
                setFormOpen(true);
              }}
            />
          ))
        )}
      </div>

      {summary.creditCardWallets.length > 0 && (
        <div className="mt-1 flex flex-col gap-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-kasflow-muted">
            Kartu Kredit ({summary.creditCardWallets.length})
          </h2>
          {summary.creditCardWallets.map((wallet) => (
            <WalletCard
              key={wallet.id}
              wallet={wallet}
              onClick={(w) => {
                setEditingWallet(w);
                setFormOpen(true);
              }}
            />
          ))}
        </div>
      )}

      <WalletFormModal
        open={formOpen}
        editingWallet={editingWallet}
        defaultScope={scopeFilter === 'business' ? 'business' : 'personal'}
        onClose={() => setFormOpen(false)}
        onSave={handleSaveWallet}
        onDelete={handleDeleteWallet}
      />

      <TransferModal
        open={transferOpen}
        wallets={allWallets}
        onClose={() => setTransferOpen(false)}
        onSubmit={handleTransfer}
      />
    </div>
  );
}
