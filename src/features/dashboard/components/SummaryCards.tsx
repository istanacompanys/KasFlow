import { ArrowDownLeft, ArrowUpRight, CreditCard } from 'lucide-react';
import { formatRupiah } from '@/core/utils/currency';
import type { WalletSummary } from '@/features/wallets/services/walletRepo';
import { Card } from '@/shared/components/ui/Card';

interface SummaryCardsProps {
  walletSummary: WalletSummary;
  todayIncome: number;
  todayExpense: number;
  monthIncome: number;
  monthExpense: number;
  onOpenWallets: () => void;
}

export function SummaryCards({
  walletSummary,
  todayIncome,
  todayExpense,
  monthIncome,
  monthExpense,
  onOpenWallets,
}: SummaryCardsProps) {
  return (
    <div className="flex flex-col gap-3">
      <Card variant="navy" className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-slate-300">Total Kas Tersedia</p>
            <p className="mt-1 text-[32px] font-bold leading-tight tabular-nums text-white">
              {formatRupiah(walletSummary.totalAvailableCash)}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenWallets}
            className="rounded-xl bg-kasflow-slate px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            Kelola
          </button>
        </div>

        {walletSummary.liquidWallets.length > 0 && (
          <div className="flex gap-2 overflow-x-auto no-scrollbar pt-1">
            {walletSummary.liquidWallets.map((w) => (
              <div
                key={w.id}
                className="shrink-0 rounded-xl bg-kasflow-slate/90 px-3 py-2 border border-slate-700"
              >
                <p className="text-[11px] text-slate-300">{w.name}</p>
                <p className="mt-0.5 text-xs font-bold tabular-nums text-white">
                  {formatRupiah(w.balance)}
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>

      {walletSummary.creditCardWallets.length > 0 && (
        <Card className="border-red-200 bg-red-50/60 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CreditCard size={18} className="text-kasflow-danger" />
              <span className="text-xs font-semibold text-kasflow-navy">
                Tagihan Kartu Kredit Berjalan
              </span>
            </div>
            <span className="text-sm font-bold tabular-nums text-kasflow-danger">
              {formatRupiah(walletSummary.totalCreditCardLiability)}
            </span>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Card className="flex flex-col gap-1.5 p-3.5">
          <div className="flex items-center gap-1.5 text-kasflow-emeraldText">
            <ArrowDownLeft size={16} />
            <span className="text-xs font-semibold">Pemasukan</span>
          </div>
          <p className="text-base font-bold tabular-nums text-kasflow-navy">
            {formatRupiah(todayIncome)}
          </p>
          <p className="text-[11px] text-kasflow-muted tabular-nums">
            Bulan ini: {formatRupiah(monthIncome, { compact: true })}
          </p>
        </Card>

        <Card className="flex flex-col gap-1.5 p-3.5">
          <div className="flex items-center gap-1.5 text-kasflow-danger">
            <ArrowUpRight size={16} />
            <span className="text-xs font-semibold">Pengeluaran</span>
          </div>
          <p className="text-base font-bold tabular-nums text-kasflow-navy">
            {formatRupiah(todayExpense)}
          </p>
          <p className="text-[11px] text-kasflow-muted tabular-nums">
            Bulan ini: {formatRupiah(monthExpense, { compact: true })}
          </p>
        </Card>
      </div>
    </div>
  );
}
