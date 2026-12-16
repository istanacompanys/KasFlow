import { useMemo, useState } from 'react';
import type { TransactionWithDetails } from '@/core/types/transaction';
import { formatRupiah } from '@/core/utils/currency';
import { toLocalDateString } from '@/core/utils/date';
import { Card } from '@/shared/components/ui/Card';

interface TrendChartProps {
  transactions: TransactionWithDetails[];
}

export function TrendChart({ transactions }: TrendChartProps) {
  const [range, setRange] = useState<'daily' | 'monthly'>('daily');

  const bars = useMemo(() => {
    if (range === 'daily') {
      const days: { label: string; key: string; income: number; expense: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = toLocalDateString(d);
        days.push({
          key,
          label: `${d.getDate()}/${d.getMonth() + 1}`,
          income: 0,
          expense: 0,
        });
      }
      const map = new Map(days.map((d) => [d.key, d]));
      for (const tx of transactions) {
        const bucket = map.get(tx.date.slice(0, 10));
        if (!bucket) continue;
        if (tx.type === 'income') bucket.income += tx.amount;
        if (tx.type === 'expense') bucket.expense += tx.amount;
      }
      return days;
    }

    // Last 6 months
    const months: { label: string; key: string; income: number; expense: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - i);
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const key = `${d.getFullYear()}-${mm}`;
      months.push({
        key,
        label: mm,
        income: 0,
        expense: 0,
      });
    }
    const map = new Map(months.map((m) => [m.key, m]));
    for (const tx of transactions) {
      const bucket = map.get(tx.date.slice(0, 7));
      if (!bucket) continue;
      if (tx.type === 'income') bucket.income += tx.amount;
      if (tx.type === 'expense') bucket.expense += tx.amount;
    }
    return months;
  }, [transactions, range]);

  const maxVal = useMemo(() => {
    const m = Math.max(1, ...bars.flatMap((b) => [b.income, b.expense]));
    return m;
  }, [bars]);

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-kasflow-navy">Tren Arus Kas</h3>
        <div className="inline-flex rounded-xl bg-kasflow-surface p-0.5">
          <button
            type="button"
            onClick={() => setRange('daily')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
              range === 'daily' ? 'bg-kasflow-navy text-white' : 'text-kasflow-muted'
            }`}
          >
            7 Hari
          </button>
          <button
            type="button"
            onClick={() => setRange('monthly')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
              range === 'monthly' ? 'bg-kasflow-navy text-white' : 'text-kasflow-muted'
            }`}
          >
            6 Bulan
          </button>
        </div>
      </div>

      <div className="flex items-end justify-between gap-2 pt-2 h-36">
        {bars.map((b) => {
          const incPct = Math.round((b.income / maxVal) * 100);
          const expPct = Math.round((b.expense / maxVal) * 100);
          return (
            <div key={b.key} className="flex flex-1 flex-col items-center gap-1.5 h-full justify-end">
              <div className="flex w-full items-end justify-center gap-1 h-24">
                <div
                  title={`Masuk: ${formatRupiah(b.income)}`}
                  className="w-2.5 rounded-t bg-kasflow-emerald transition-all"
                  style={{ height: `${Math.max(b.income > 0 ? 6 : 0, incPct)}%` }}
                />
                <div
                  title={`Keluar: ${formatRupiah(b.expense)}`}
                  className="w-2.5 rounded-t bg-kasflow-danger transition-all"
                  style={{ height: `${Math.max(b.expense > 0 ? 6 : 0, expPct)}%` }}
                />
              </div>
              <span className="text-[10px] font-medium text-kasflow-muted">{b.label}</span>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-center gap-4 text-[11px] text-kasflow-muted">
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm bg-kasflow-emerald" />
          Pemasukan
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm bg-kasflow-danger" />
          Pengeluaran
        </span>
      </div>
    </Card>
  );
}
