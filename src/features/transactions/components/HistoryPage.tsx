import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, List } from 'lucide-react';
import type { Category } from '@/core/types/category';
import type { TransactionFilter, TransactionWithDetails } from '@/core/types/transaction';
import type { Wallet } from '@/core/types/wallet';
import { formatRupiah } from '@/core/utils/currency';
import { formatDateHeader, formatMonthYearLabel, getCurrentMonthYear, toLocalDateString } from '@/core/utils/date';
import { ScopeToggle } from '@/shared/components/layout/ScopeToggle';
import { Card } from '@/shared/components/ui/Card';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { FilterBar } from './components/FilterBar';
import { TransactionItem } from './components/TransactionItem';

interface HistoryPageProps {
  transactions: TransactionWithDetails[];
  wallets: Wallet[];
  categories: Category[];
  filter: TransactionFilter;
  loading: boolean;
  onChangeFilter: (next: TransactionFilter) => void;
  onEditTransaction: (tx: TransactionWithDetails) => void;
}

export function HistoryPage({
  transactions,
  wallets,
  categories,
  filter,
  loading,
  onChangeFilter,
  onEditTransaction,
}: HistoryPageProps) {
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [monthYear, setMonthYear] = useState(getCurrentMonthYear());
  const [selectedDay, setSelectedDay] = useState<string>(toLocalDateString());

  const groupedByDate = useMemo(() => {
    const groups = new Map<string, TransactionWithDetails[]>();
    for (const tx of transactions) {
      const dateKey = tx.date.slice(0, 10);
      const list = groups.get(dateKey) ?? [];
      list.push(tx);
      groups.set(dateKey, list);
    }
    return Array.from(groups.entries());
  }, [transactions]);

  const calendarDays = useMemo(() => {
    const [y, m] = monthYear.split('-').map(Number);
    const firstDay = new Date(y, m - 1, 1);
    const daysInMonth = new Date(y, m, 0).getDate();
    const startOffset = firstDay.getDay();

    const dailyMap = new Map<string, { income: number; expense: number }>();
    for (const tx of transactions) {
      const key = tx.date.slice(0, 10);
      if (!key.startsWith(monthYear)) continue;
      const cur = dailyMap.get(key) ?? { income: 0, expense: 0 };
      if (tx.type === 'income') cur.income += tx.amount;
      if (tx.type === 'expense') cur.expense += tx.amount;
      dailyMap.set(key, cur);
    }

    const cells: { dateStr: string | null; day: number | null; income: number; expense: number }[] = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ dateStr: null, day: null, income: 0, expense: 0 });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = m < 10 ? `0${m}` : `${m}`;
      const dd = d < 10 ? `0${d}` : `${d}`;
      const dateStr = `${y}-${mm}-${dd}`;
      const stats = dailyMap.get(dateStr) ?? { income: 0, expense: 0 };
      cells.push({ dateStr, day: d, income: stats.income, expense: stats.expense });
    }
    return cells;
  }, [monthYear, transactions]);

  const selectedDayTransactions = useMemo(
    () => transactions.filter((tx) => tx.date.slice(0, 10) === selectedDay),
    [transactions, selectedDay]
  );

  const shiftMonth = (delta: number) => {
    const [y, m] = monthYear.split('-').map(Number);
    const next = new Date(y, m - 1 + delta, 1);
    const nextStr = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
    setMonthYear(nextStr);
  };

  return (
    <div className="flex flex-col gap-3">
      <ScopeToggle />

      <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-white p-1 border border-kasflow-border">
        <button
          type="button"
          onClick={() => setViewMode('list')}
          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold ${
            viewMode === 'list' ? 'bg-kasflow-accent text-white' : 'text-kasflow-muted'
          }`}
        >
          <List size={16} />
          <span>Daftar Mutasi</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode('calendar')}
          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold ${
            viewMode === 'calendar' ? 'bg-kasflow-accent text-white' : 'text-kasflow-muted'
          }`}
        >
          <CalendarDays size={16} />
          <span>Kalender Transaksi</span>
        </button>
      </div>

      {viewMode === 'list' ? (
        <>
          <FilterBar
            filter={filter}
            wallets={wallets}
            categories={categories}
            onChange={onChangeFilter}
          />

          {loading ? (
            <Card>
              <p className="text-sm text-kasflow-muted">Memuat riwayat transaksi...</p>
            </Card>
          ) : groupedByDate.length === 0 ? (
            <EmptyState
              icon={<List size={22} />}
              title="Belum ada transaksi"
              description="Tekan tombol (+) di tengah bawah untuk mulai mencatat."
            />
          ) : (
            <div className="flex flex-col gap-4">
              {groupedByDate.map(([dateKey, items]) => (
                <div key={dateKey} className="flex flex-col gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-kasflow-muted">
                    {formatDateHeader(dateKey)}
                  </p>
                  {items.map((tx) => (
                    <TransactionItem key={tx.id} transaction={tx} onClick={onEditTransaction} />
                  ))}
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="flex flex-col gap-3">
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-kasflow-surface"
              >
                <ChevronLeft size={18} />
              </button>
              <p className="text-sm font-bold text-kasflow-navy">
                {formatMonthYearLabel(monthYear)}
              </p>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-kasflow-surface"
              >
                <ChevronRight size={18} />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-kasflow-muted mb-1">
              {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((cell, idx) => {
                if (!cell.dateStr || cell.day === null) {
                  return <div key={`empty-${idx}`} className="h-12" />;
                }
                const isSelected = cell.dateStr === selectedDay;
                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    onClick={() => setSelectedDay(cell.dateStr!)}
                    className={`flex h-12 flex-col items-center justify-center rounded-xl border text-xs transition-colors ${
                      isSelected
                        ? 'border-kasflow-accent bg-kasflow-badgeBg font-bold text-kasflow-badgeText'
                        : 'border-transparent hover:bg-kasflow-surface'
                    }`}
                  >
                    <span>{cell.day}</span>
                    <div className="mt-0.5 flex gap-1">
                      {cell.income > 0 && <span className="h-1.5 w-1.5 rounded-full bg-kasflow-emerald" />}
                      {cell.expense > 0 && <span className="h-1.5 w-1.5 rounded-full bg-kasflow-danger" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-kasflow-muted">
                {formatDateHeader(selectedDay)}
              </p>
              <span className="text-xs text-kasflow-muted">
                {formatRupiah(
                  selectedDayTransactions
                    .filter((t) => t.type === 'expense')
                    .reduce((s, t) => s + t.amount, 0)
                )}{' '}
                keluar
              </span>
            </div>

            {selectedDayTransactions.length === 0 ? (
              <EmptyState
                title="Tidak ada mutasi di tanggal ini"
                description="Pilih tanggal lain pada kalender di atas."
              />
            ) : (
              selectedDayTransactions.map((tx) => (
                <TransactionItem key={tx.id} transaction={tx} onClick={onEditTransaction} />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
