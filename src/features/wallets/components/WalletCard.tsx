import { CreditCard, Landmark, Smartphone, Store, Wallet as WalletIcon } from 'lucide-react';
import type { Wallet, WalletType } from '@/core/types/wallet';
import { formatRupiah } from '@/core/utils/currency';
import { Badge } from '@/shared/components/ui/Badge';

interface WalletCardProps {
  wallet: Wallet;
  onClick?: (wallet: Wallet) => void;
}

const TYPE_LABELS: Record<WalletType, string> = {
  cash: 'Tunai',
  bank: 'Bank',
  ewallet: 'E-Wallet',
  credit_card: 'Kartu Kredit',
};

function getWalletIcon(wallet: Wallet) {
  if (wallet.type === 'credit_card') return CreditCard;
  if (wallet.type === 'bank') return Landmark;
  if (wallet.type === 'ewallet') return Smartphone;
  if (wallet.scope === 'business') return Store;
  return WalletIcon;
}

export function WalletCard({ wallet, onClick }: WalletCardProps) {
  const Icon = getWalletIcon(wallet);
  const isCreditCard = wallet.type === 'credit_card';

  return (
    <button
      type="button"
      onClick={() => onClick?.(wallet)}
      className="flex min-h-[68px] w-full items-center justify-between gap-3 rounded-card border border-kasflow-border bg-white p-3.5 text-left shadow-sm transition-colors hover:bg-kasflow-surface active:scale-[0.99]"
    >
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
            isCreditCard
              ? 'bg-red-50 text-kasflow-danger'
              : wallet.scope === 'business'
                ? 'bg-amber-50 text-kasflow-warningText'
                : 'bg-kasflow-badgeBg text-kasflow-badgeText'
          }`}
        >
          <Icon size={20} />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-kasflow-navy">{wallet.name}</p>
          <div className="mt-1 flex items-center gap-1.5">
            <Badge variant={wallet.scope === 'business' ? 'warning' : 'accent'}>
              {wallet.scope === 'business' ? 'Usaha' : 'Pribadi'}
            </Badge>
            <span className="text-xs text-kasflow-muted">{TYPE_LABELS[wallet.type]}</span>
          </div>
        </div>
      </div>

      <div className="shrink-0 text-right">
        <p
          className={`text-sm font-bold tabular-nums ${
            isCreditCard ? 'text-kasflow-danger' : 'text-kasflow-navy'
          }`}
        >
          {formatRupiah(wallet.balance)}
        </p>
        {isCreditCard && <p className="text-[11px] text-kasflow-muted">Tagihan berjalan</p>}
      </div>
    </button>
  );
}
