import { LayoutGrid, Store, User } from 'lucide-react';
import type { ScopeFilter } from '@/core/types/common';
import { useScope } from '@/shared/hooks/useScope';

const OPTIONS: { value: ScopeFilter; label: string; icon: typeof LayoutGrid }[] = [
  { value: 'all', label: 'Semua', icon: LayoutGrid },
  { value: 'personal', label: 'Pribadi', icon: User },
  { value: 'business', label: 'Usaha', icon: Store },
];

export function ScopeToggle() {
  const { scopeFilter, setScopeFilter } = useScope();

  return (
    <div className="inline-flex w-full rounded-2xl bg-kasflow-surface p-1 border border-kasflow-border">
      {OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = scopeFilter === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => setScopeFilter(opt.value)}
            className={`flex flex-1 min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-all ${
              active
                ? 'bg-kasflow-navy text-white shadow-sm'
                : 'text-kasflow-muted hover:text-kasflow-navy'
            }`}
          >
            <Icon size={16} />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
