interface ProgressBarProps {
  value: number;
  max: number;
  variant?: 'budget' | 'goal';
  className?: string;
}

export function ProgressBar({
  value,
  max,
  variant = 'budget',
  className = '',
}: ProgressBarProps) {
  const pct = max > 0 ? Math.min(100, Math.max(0, Math.round((value / max) * 100))) : 0;
  const rawPct = max > 0 ? Math.round((value / max) * 100) : 0;

  let barColor = 'bg-kasflow-emerald';
  if (variant === 'budget') {
    if (rawPct >= 100) {
      barColor = 'bg-kasflow-danger';
    } else if (rawPct >= 80) {
      barColor = 'bg-kasflow-warning';
    } else {
      barColor = 'bg-kasflow-emerald';
    }
  } else {
    barColor = 'bg-kasflow-accent';
  }

  return (
    <div className={`h-2.5 w-full overflow-hidden rounded-full bg-kasflow-surface ${className}`}>
      <div
        className={`h-full rounded-full transition-all duration-300 ${barColor}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
