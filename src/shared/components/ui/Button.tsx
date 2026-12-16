import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'md' | 'lg';
  fullWidth?: boolean;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  children,
  disabled,
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-colors active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none';

  const sizeClass = size === 'lg' ? 'min-h-[56px] px-5 text-sm' : 'min-h-[48px] px-4 text-sm';

  const variantClass =
    variant === 'primary'
      ? 'bg-kasflow-accent text-white hover:bg-blue-700'
      : variant === 'secondary'
        ? 'bg-kasflow-surface text-kasflow-navy border border-kasflow-border hover:bg-slate-200'
        : variant === 'danger'
          ? 'bg-kasflow-danger text-white hover:bg-red-700'
          : 'bg-transparent text-kasflow-muted hover:bg-kasflow-surface';

  const widthClass = fullWidth ? 'w-full' : '';

  return (
    <button
      className={`${base} ${sizeClass} ${variantClass} ${widthClass} ${className}`}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}
