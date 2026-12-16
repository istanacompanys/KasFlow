import { BellRing, ChevronRight, Target } from 'lucide-react';
import type { SubView } from '@/core/types/common';
import type { TransactionWithDetails } from '@/core/types/transaction';
import { formatRupiah } from '@/core/utils/currency';
import { daysUntil, formatDateShort } from '@/core/utils/date';
import { ScopeToggle } from '@/shared/components/layout/ScopeToggle';
import { Badge } from '@/shared/components/ui/Badge';
import { Card } from '@/shared/components/ui/Card';
import { ProgressBar } from '@/shared/components/ui/ProgressBar';
import { BudgetAlertStrip } from './components/BudgetAlertStrip';
import { SummaryCards } from './components/SummaryCards';
import { TodayTransactions } from './components/TodayTransactions';
import type { DashboardData } from './hooks/useDashboard';

interface DashboardPageProps {
  data: DashboardData;
  loading: boolean;
  onEditTransaction: (tx: TransactionWithDetails) => void;
  onNavigateSubView: (subView: Exclude<SubView, null>) => void;
  onViewHistory: () => void;
}

export function DashboardPage({
  data,
  loading,
  onEditTransaction,
  onNavigateSubView,
  onViewHistory,
}: DashboardPageProps) {
  const hasDueReminders = data.upcomingBills.length > 0 || data.upcomingDebts.length > 0;

  return (
    <div className="flex flex-col gap-3">
      <ScopeToggle />

      <SummaryCards
        walletSummary={data.walletSummary}
        todayIncome={data.todayIncome}
        todayExpense={data.todayExpense}
        monthIncome={data.monthIncome}
        monthExpense={data.monthExpense}
        onOpenWallets={() => onNavigateSubView('wallets')}
      />

      <BudgetAlertStrip
        budgets={data.budgets}
        onOpenBudgets={() => onNavigateSubView('budgets')}
      />

      {(data.nearestGoal || hasDueReminders) && (
        <div className="flex flex-col gap-3">
          {hasDueReminders && (
            <Card className="border-amber-200 bg-amber-50/70 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-kasflow-warningText">
                  <BellRing size={15} />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Pengingat Jatuh Tempo
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onNavigateSubView(data.upcomingBills.length > 0 ? 'recurring' : 'debts')
                  }
                  className="inline-flex items-center gap-0.5 text-xs font-semibold text-kasflow-accent"
                >
                  <span>Lihat</span>
                  <ChevronRight size={14} />
                </button>
              </div>

              <div className="flex flex-col gap-1.5">
                {data.upcomingBills.slice(0, 2).map((bill) => {
                  const diff = daysUntil(bill.next_due_date);
                  return (
                    <div key={bill.id} className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-kasflow-navy">
                        {bill.name} ({formatRupiah(bill.amount)})
                      </span>
                      <Badge variant={diff <= 3 ? 'danger' : 'warning'}>
                        {diff <= 0 ? 'Hari ini' : `H-${diff}`}
                      </Badge>
                    </div>
                  );
                })}
                {data.upcomingDebts.slice(0, 2).map((debt) => (
                  <div key={debt.id} className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-kasflow-navy">
                      {debt.type === 'debt' ? 'Utang' : 'Piutang'}: {debt.person_name}
                    </span>
                    <span className="text-kasflow-muted">
                      {debt.due_date ? formatDateShort(debt.due_date) : ''}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {data.nearestGoal && (
            <Card className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Target size={15} className="text-kasflow-accent" />
                  <span className="text-xs font-bold text-kasflow-navy">
                    Target: {data.nearestGoal.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateSubView('goals')}
                  className="inline-flex items-center gap-0.5 text-xs font-semibold text-kasflow-accent"
                >
                  <span>Goals</span>
                  <ChevronRight size={14} />
                </button>
              </div>
              <ProgressBar
                value={data.nearestGoal.current_amount}
                max={data.nearestGoal.target_amount}
                variant="goal"
              />
              <div className="flex items-center justify-between text-[11px] tabular-nums text-kasflow-muted">
                <span>{formatRupiah(data.nearestGoal.current_amount)} terkumpul</span>
                <span>Target {formatRupiah(data.nearestGoal.target_amount)}</span>
              </div>
            </Card>
          )}
        </div>
      )}

      {loading ? (
        <Card>
          <p className="text-sm text-kasflow-muted">Memuat ringkasan hari ini...</p>
        </Card>
      ) : (
        <TodayTransactions
          transactions={data.todayTransactions}
          onEditTransaction={onEditTransaction}
          onViewAll={onViewHistory}
        />
      )}
    </div>
  );
}
