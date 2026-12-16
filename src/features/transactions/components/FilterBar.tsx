import { useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import type { Category } from '@/core/types/category';
import type { TransactionFilter, TransactionType } from '@/core/types/transaction';
import type { Wallet } from '@/core/types/wallet';

interface FilterBarProps {
  filter: TransactionFilter;
  wallets: Wallet[];
  categories: Category[];
  onChange: (next: TransactionFilter) => void;
}

const TYPE_OPTIONS: { value: TransactionType | 'all'; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'expense', label: 'Keluar' },
  { value: 'income', label: 'Masuk' },
  { value: 'transfer', label: 'Transfer' },
];

export function FilterBar({ filter, wallets, categories, onChange }: FilterBarProps) {
  const [expanded, setExpanded] = useState(false);

  const hasActiveAdvanced =
    (filter.type && filter.type !== 'all') ||
    (filter.wallet_id && filter.wallet_id !== 'all') ||
    (filter.category_id && filter.category_id !== 'all') ||
    Boolean(filter.start_date) ||
    Boolean(filter.end_date);

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-kasflow-muted"
          />
          <input
            type="text"
            value={filter.search ?? ''}
            onChange={(e) => onChange({ ...filter, search: e.target.value })}
            placeholder="Cari catatan, kategori, dompet..."
            className="min-h-[48px] w-full rounded-xl border border-kasflow-border bg-white pl-10 pr-3 text-sm text-kasflow-navy focus:border-kasflow-accent focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-label="Filter lanjutan"
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition-colors ${
            expanded || hasActiveAdvanced
              ? 'border-kasflow-accent bg-kasflow-badgeBg text-kasflow-badgeText'
              : 'border-kasflow-border bg-white text-kasflow-muted'
          }`}
        >
          <SlidersHorizontal size={18} />
        </button>
      </div>

      {expanded && (
        <div className="flex flex-col gap-3 rounded-card border border-kasflow-border bg-white p-3.5">
          <div className="grid grid-cols-4 gap-1.5">
            {TYPE_OPTIONS.map((opt) => {
              const active = (filter.type ?? 'all') === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChange({ ...filter, type: opt.value })}
                  className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-kasflow-navy text-white'
                      : 'bg-kasflow-surface text-kasflow-muted'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={filter.wallet_id ?? 'all'}
              onChange={(e) => onChange({ ...filter, wallet_id: e.target.value })}
              className="min-h-[44px] rounded-xl border border-kasflow-border bg-white px-2.5 text-xs text-kasflow-navy"
            >
              <option value="all">Semua Dompet</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>

            <select
              value={filter.category_id ?? 'all'}
              onChange={(e) => onChange({ ...filter, category_id: e.target.value })}
              className="min-h-[44px] rounded-xl border border-kasflow-border bg-white px-2.5 text-xs text-kasflow-navy"
            >
              <option value="all">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[11px] text-kasflow-muted">Dari Tanggal</label>
              <input
                type="date"
                value={filter.start_date ?? ''}
                onChange={(e) => onChange({ ...filter, start_date: e.target.value || undefined })}
                className="min-h-[44px] w-full rounded-xl border border-kasflow-border bg-white px-2.5 text-xs text-kasflow-navy"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-kasflow-muted">Sampai Tanggal</label>
              <input
                type="date"
                value={filter.end_date ?? ''}
                onChange={(e) => onChange({ ...filter, end_date: e.target.value || undefined })}
                className="min-h-[44px] w-full rounded-xl border border-kasflow-border bg-white px-2.5 text-xs text-kasflow-navy"
              />
            </div>
          </div>

          {hasActiveAdvanced && (
            <button
              type="button"
              onClick={() => onChange({ search: filter.search })}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-kasflow-surface text-xs font-semibold text-kasflow-muted hover:text-kasflow-navy"
            >
              <RotateCcw size={14} />
              <span>Reset Filter</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
