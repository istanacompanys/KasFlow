import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-kasflow-border bg-white px-6 py-8 text-center">
      {icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-kasflow-surface text-kasflow-muted">
          {icon}
        </div>
      )}
      <p className="text-sm font-semibold text-kasflow-navy">{title}</p>
      {description && <p className="mt-1 text-xs text-kasflow-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
