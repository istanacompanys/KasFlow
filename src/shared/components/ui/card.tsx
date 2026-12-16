import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'navy' | 'slate';
  children: ReactNode;
}

export function Card({ variant = 'default', className = '', children, ...props }: CardProps) {
  const variantClass =
    variant === 'navy'
      ? 'bg-kasflow-navy text-white border border-kasflow-slate'
      : variant === 'slate'
        ? 'bg-kasflow-slate text-white border border-slate-700'
        : 'bg-white text-kasflow-navy border border-kasflow-border';

  return (
    <div className={`rounded-card p-4 shadow-sm ${variantClass} ${className}`} {...props}>
      {children}
    </div>
  );
}
