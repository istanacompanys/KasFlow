import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from 'lucide-react';
import type { TransactionWithDetails } from '@/core/types/transaction';
import { formatRupiah } from '@/core/utils/currency';
import { formatTime } from '@/core/utils/date';
import { Badge } from '@/shared/components/ui/Badge';

interface TransactionItemProps {
  transaction: TransactionWithDetails;
  onClick?: (tx: TransactionWithDetails) => void;
}

export function TransactionItem({ transaction, onClick }: TransactionItemProps) {
  const isIncome = transaction.type === 'income';
  const isExpense = transaction.type === 'expense';
  const isTransfer = transaction.type === 'transfer';

  const Icon = isIncome ? ArrowDownLeft : isExpense ? ArrowUpRight : ArrowLeftRight;

  const iconBg = isIncome
    ? 'bg-emerald-50 text-kasflow-emeraldText'
    : isExpense
      ? 'bg-red-50 text-kasflow-danger'
      : 'bg-kasflow-badgeBg text-kasflow-badgeText';

  const amountColor = isIncome
    ? 'text-kasflow-emeraldText'
    : isExpense
      ? 'text-kasflow-danger'
      : 'text-kasflow-navy';

  const formattedAmount = isIncome
    ? `+${formatRupiah(transaction.amount)}`
    : isExpense
      ? `-${formatRupiah(transaction.amount)}`
      : formatRupiah(transaction.amount);

  const title = isTransfer
    ? `${transaction.wallet_name} → ${transaction.to_wallet_name ?? '?'}`
    : transaction.category_name ?? 'Transaksi';

  const time = formatTime(transaction.date);

  return (
    <button
      type="button"
      onClick={() => onClick?.(transaction)}
      className="flex min-h-[64px] w-full items-center justify-between gap-3 rounded-card border border-kasflow-border bg-white px-3.5 py-3 text-left transition-colors hover:bg-kasflow-surface active:scale-[0.99]"
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
          <Icon size={18} />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-sm font-semibold text-kasflow-navy">{title}</p>
            {transaction.cross_scope_tag === 'prive' && <Badge variant="warning">Prive</Badge>}
            {transaction.cross_scope_tag === 'setor_modal' && (
              <Badge variant="emerald">Setor Modal</Badge>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-kasflow-muted">
            {isTransfer ? 'Transfer' : transaction.wallet_name}
            {transaction.note ? ` · ${transaction.note}` : ''}
            {time ? ` · ${time}` : ''}
          </p>
        </div>
      </div>

      <p className={`shrink-0 text-sm font-bold tabular-nums ${amountColor}`}>
        {formattedAmount}
      </p>
    </button>
  );
}
