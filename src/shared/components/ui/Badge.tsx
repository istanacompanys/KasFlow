import type { ReactNode } from 'react';

interface BadgeProps {
  variant?: 'accent' | 'emerald' | 'warning' | 'danger' | 'neutral';
  children: ReactNode;
  className?: string;
}

export function Badge({ variant = 'accent', children, className = '' }: BadgeProps) {
  const variantClass =
    variant === 'accent'
      ? 'bg-kasflow-badgeBg text-kasflow-badgeText'
      : variant === 'emerald'
        ? 'bg-emerald-100 text-kasflow-emeraldText'
        : variant === 'warning'
          ? 'bg-amber-100 text-kasflow-warningText'
          : variant === 'danger'
            ? 'bg-red-100 text-kasflow-danger'
            : 'bg-kasflow-surface text-kasflow-muted';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${variantClass} ${className}`}
    >
      {children}
    </span>
  );
}
