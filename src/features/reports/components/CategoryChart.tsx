import { useMemo, useState } from 'react';
import type { TransactionWithDetails } from '@/core/types/transaction';
import { formatRupiah } from '@/core/utils/currency';
import { Card } from '@/shared/components/ui/Card';

interface CategoryChartProps {
  transactions: TransactionWithDetails[];
}

const PALETTE = [
  '#2563EB',
  '#10B981',
  '#F59E0B',
  '#DC2626',
  '#7C3AED',
  '#0891B2',
  '#DB2777',
  '#475569',
];

export function CategoryChart({ transactions }: CategoryChartProps) {
  const [mode, setMode] = useState<'expense' | 'income'>('expense');

  const slices = useMemo(() => {
    const map = new Map<string, { name: string; total: number; color: string }>();
    let idx = 0;

    for (const tx of transactions) {
      if (tx.type !== mode) continue;
      const key = tx.category_name ?? 'Lainnya';
      const existing = map.get(key);
      if (existing) {
        existing.total += tx.amount;
      } else {
        map.set(key, {
          name: key,
          total: tx.amount,
          color: tx.category_color ?? PALETTE[idx % PALETTE.length],
        });
        idx++;
      }
    }

    const items = Array.from(map.values()).sort((a, b) => b.total - a.total);
    const grandTotal = items.reduce((s, i) => s + i.total, 0);

    return {
      grandTotal,
      items: items.map((item) => ({
        ...item,
        percentage: grandTotal > 0 ? Math.round((item.total / grandTotal) * 100) : 0,
      })),
    };
  }, [transactions, mode]);

  const circumference = 2 * Math.PI * 42;
  let cumulativePct = 0;

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-kasflow-navy">Proporsi per Kategori</h3>
        <div className="inline-flex rounded-xl bg-kasflow-surface p-0.5">
          <button
            type="button"
            onClick={() => setMode('expense')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
              mode === 'expense' ? 'bg-kasflow-navy text-white' : 'text-kasflow-muted'
            }`}
          >
            Keluar
          </button>
          <button
            type="button"
            onClick={() => setMode('income')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
              mode === 'income' ? 'bg-kasflow-navy text-white' : 'text-kasflow-muted'
            }`}
          >
            Masuk
          </button>
        </div>
      </div>

      {slices.items.length === 0 ? (
        <p className="py-6 text-center text-xs text-kasflow-muted">
          Belum ada data {mode === 'expense' ? 'pengeluaran' : 'pemasukan'}.
        </p>
      ) : (
        <div className="flex items-center gap-4">
          <div className="relative h-28 w-28 shrink-0">
            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
              {slices.items.map((slice) => {
                const ratio = slice.total / slices.grandTotal;
                const strokeDasharray = `${ratio * circumference} ${circumference}`;
                const strokeDashoffset = -cumulativePct * circumference;
                cumulativePct += ratio;
                return (
                  <circle
                    key={slice.name}
                    cx="50"
                    cy="50"
                    r="42"
                    fill="transparent"
                    stroke={slice.color}
                    strokeWidth="14"
                    strokeDasharray={strokeDasharray}
                    strokeDashoffset={strokeDashoffset}
                  />
                );
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[10px] text-kasflow-muted">Total</span>
              <span className="text-[11px] font-bold tabular-nums text-kasflow-navy">
                {formatRupiah(slices.grandTotal, { compact: true })}
              </span>
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            {slices.items.slice(0, 5).map((item) => (
              <div key={item.name} className="flex items-center justify-between gap-2 text-xs">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate text-kasflow-navy">{item.name}</span>
                </div>
                <span className="shrink-0 font-semibold tabular-nums text-kasflow-muted">
                  {item.percentage}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
