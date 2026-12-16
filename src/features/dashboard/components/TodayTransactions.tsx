import { ChevronRight, ReceiptText } from 'lucide-react';
import type { TransactionWithDetails } from '@/core/types/transaction';
import { TransactionItem } from '@/features/transactions/components/TransactionItem';
import { EmptyState } from '@/shared/components/ui/EmptyState';

interface TodayTransactionsProps {
  transactions: TransactionWithDetails[];
  onEditTransaction: (tx: TransactionWithDetails) => void;
  onViewAll: () => void;
}

export function TodayTransactions({
  transactions,
  onEditTransaction,
  onViewAll,
}: TodayTransactionsProps) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wider text-kasflow-muted">
          Transaksi Hari Ini ({transactions.length})
        </h3>
        <button
          type="button"
          onClick={onViewAll}
          className="inline-flex items-center gap-0.5 text-xs font-semibold text-kasflow-accent"
        >
          <span>Semua Riwayat</span>
          <ChevronRight size={14} />
        </button>
      </div>

      {transactions.length === 0 ? (
        <EmptyState
          icon={<ReceiptText size={22} />}
          title="Belum ada transaksi hari ini"
          description="Ketuk tombol (+) di tengah bawah untuk mencatat cepat."
        />
      ) : (
        <div className="flex flex-col gap-2">
          {transactions.map((tx) => (
            <TransactionItem key={tx.id} transaction={tx} onClick={onEditTransaction} />
          ))}
        </div>
      )}
    </div>
  );
}
