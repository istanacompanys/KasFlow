import { AlertTriangle, ChevronRight } from 'lucide-react';
import type { BudgetWithProgress } from '@/core/types/budget';
import { formatRupiah } from '@/core/utils/currency';
import { Card } from '@/shared/components/ui/Card';
import { ProgressBar } from '@/shared/components/ui/ProgressBar';

interface BudgetAlertStripProps {
  budgets: BudgetWithProgress[];
  onOpenBudgets: () => void;
}

export function BudgetAlertStrip({ budgets, onOpenBudgets }: BudgetAlertStripProps) {
  if (budgets.length === 0) return null;

  const prioritized = [...budgets].sort((a, b) => b.percentage - a.percentage).slice(0, 2);
  const hasAlert = prioritized.some((b) => b.status !== 'safe');

  return (
    <Card className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          {hasAlert && <AlertTriangle size={15} className="text-kasflow-warningText" />}
          <h3 className="text-xs font-bold uppercase tracking-wider text-kasflow-muted">
            Limit Budget
          </h3>
        </div>
        <button
          type="button"
          onClick={onOpenBudgets}
          className="inline-flex items-center gap-0.5 text-xs font-semibold text-kasflow-accent"
        >
          <span>Atur</span>
          <ChevronRight size={14} />
        </button>
      </div>

      <div className="flex flex-col gap-2.5">
        {prioritized.map((b) => (
          <div key={b.id} className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-kasflow-navy">
                {b.category_name ?? 'Limit Global'} ({b.period === 'daily' ? 'Harian' : 'Bulanan'})
              </span>
              <span
                className={`font-bold tabular-nums ${
                  b.status === 'over'
                    ? 'text-kasflow-danger'
                    : b.status === 'warning'
                      ? 'text-kasflow-warningText'
                      : 'text-kasflow-emeraldText'
                }`}
              >
                {b.percentage}% · {formatRupiah(b.spent_amount, { compact: true })} /{' '}
                {formatRupiah(b.amount_limit, { compact: true })}
              </span>
            </div>
            <ProgressBar value={b.spent_amount} max={b.amount_limit} variant="budget" />
          </div>
        ))}
      </div>
    </Card>
  );
}
