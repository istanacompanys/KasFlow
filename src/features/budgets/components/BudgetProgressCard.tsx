import { AlertTriangle, Trash2 } from 'lucide-react';
import type { BudgetPeriod, BudgetWithProgress } from '@/core/types/budget';
import { formatRupiah } from '@/core/utils/currency';
import { Badge } from '@/shared/components/ui/Badge';
import { Card } from '@/shared/components/ui/Card';
import { ProgressBar } from '@/shared/components/ui/ProgressBar';

interface BudgetProgressCardProps {
  budget: BudgetWithProgress;
  onDelete?: (id: string) => void;
}

const PERIOD_LABELS: Record<BudgetPeriod, string> = {
  daily: 'Harian',
  weekly: 'Mingguan',
  monthly: 'Bulanan',
  yearly: 'Tahunan',
};

export function BudgetProgressCard({ budget, onDelete }: BudgetProgressCardProps) {
  const statusColor =
    budget.status === 'over'
      ? 'text-kasflow-danger'
      : budget.status === 'warning'
        ? 'text-kasflow-warningText'
        : 'text-kasflow-emeraldText';

  return (
    <Card className="flex flex-col gap-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="text-sm font-bold text-kasflow-navy">
              {budget.category_name ?? 'Limit Global'}
            </p>
            <Badge variant={budget.scope === 'business' ? 'warning' : 'accent'}>
              {budget.scope === 'business' ? 'Usaha' : 'Pribadi'}
            </Badge>
            <Badge variant="neutral">{PERIOD_LABELS[budget.period]}</Badge>
          </div>
          <p className="mt-1 text-xs tabular-nums text-kasflow-muted">
            {formatRupiah(budget.spent_amount)} / {formatRupiah(budget.amount_limit)}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <span className={`text-sm font-bold tabular-nums ${statusColor}`}>
            {budget.percentage}%
          </span>
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(budget.id)}
              aria-label="Hapus limit budget"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-kasflow-muted hover:bg-red-50 hover:text-kasflow-danger"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      </div>

      <ProgressBar value={budget.spent_amount} max={budget.amount_limit} variant="budget" />

      {budget.status !== 'safe' && (
        <div
          className={`flex items-center gap-1.5 text-xs font-semibold ${
            budget.status === 'over' ? 'text-kasflow-danger' : 'text-kasflow-warningText'
          }`}
        >
          <AlertTriangle size={14} />
          <span>
            {budget.status === 'over'
              ? 'Melebihi batas anggaran!'
              : 'Mendekati batas anggaran (≥ 80%).'}
          </span>
        </div>
      )}
    </Card>
  );
}
