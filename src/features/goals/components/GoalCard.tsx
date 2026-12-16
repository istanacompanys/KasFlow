import { useState } from 'react';
import { Plus, Target, Trash2 } from 'lucide-react';
import type { Goal } from '@/core/types/debt';
import { formatRupiah } from '@/core/utils/currency';
import { formatDateShort } from '@/core/utils/date';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { ProgressBar } from '@/shared/components/ui/ProgressBar';

interface GoalCardProps {
  goal: Goal;
  onAddFund: (id: string, amount: number) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function GoalCard({ goal, onAddFund, onDelete }: GoalCardProps) {
  const [adding, setAdding] = useState(false);
  const [amountStr, setAmountStr] = useState('');

  const pct =
    goal.target_amount > 0
      ? Math.min(100, Math.round((goal.current_amount / goal.target_amount) * 100))
      : 0;
  const completed = goal.current_amount >= goal.target_amount;

  const handleAdd = async () => {
    const amt = Number(amountStr.replace(/[^\d]/g, ''));
    if (!amt || amt <= 0) return;
    await onAddFund(goal.id, amt);
    setAmountStr('');
    setAdding(false);
  };

  return (
    <Card className="flex flex-col gap-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-kasflow-badgeBg text-kasflow-badgeText">
            <Target size={18} />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-bold text-kasflow-navy">{goal.name}</p>
              <Badge variant={goal.scope === 'business' ? 'warning' : 'accent'}>
                {goal.scope === 'business' ? 'Usaha' : 'Pribadi'}
              </Badge>
              {completed && <Badge variant="emerald">Tercapai</Badge>}
            </div>
            <p className="mt-0.5 text-xs text-kasflow-muted">
              {goal.deadline ? `Target: ${formatDateShort(goal.deadline)}` : 'Tanpa batas waktu'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <span className="text-sm font-bold tabular-nums text-kasflow-accent">{pct}%</span>
          <button
            type="button"
            onClick={() => onDelete(goal.id)}
            aria-label="Hapus target"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-kasflow-muted hover:bg-red-50 hover:text-kasflow-danger"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      <ProgressBar value={goal.current_amount} max={goal.target_amount} variant="goal" />

      <div className="flex items-center justify-between text-xs tabular-nums">
        <span className="font-semibold text-kasflow-navy">{formatRupiah(goal.current_amount)}</span>
        <span className="text-kasflow-muted">dari {formatRupiah(goal.target_amount)}</span>
      </div>

      {!completed && (
        adding ? (
          <div className="flex gap-2 pt-1">
            <input
              type="number"
              inputMode="numeric"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              placeholder="Nominal tambahan..."
              className="min-h-[44px] flex-1 rounded-xl border border-kasflow-border px-3 text-sm tabular-nums"
            />
            <Button type="button" onClick={handleAdd}>
              Simpan
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            variant="secondary"
            onClick={() => setAdding(true)}
            className="min-h-[44px]"
          >
            <Plus size={16} />
            <span>Tambah Dana Terkumpul</span>
          </Button>
        )
      )}
    </Card>
  );
}
