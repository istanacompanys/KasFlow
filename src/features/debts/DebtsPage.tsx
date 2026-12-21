import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2, HandCoins, Pause, Play, Plus, Trash2 } from 'lucide-react';
import type { Category } from '@/core/types/category';
import type { Debt, DebtType, RecurringBill } from '@/core/types/debt';
import type { Wallet } from '@/core/types/wallet';
import { formatRupiah } from '@/core/utils/currency';
import { daysUntil, formatDateShort } from '@/core/utils/date';
import { ScopeToggle } from '@/shared/components/layout/ScopeToggle';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { ProgressBar } from '@/shared/components/ui/ProgressBar';
import { useScope } from '@/shared/hooks/useScope';
import { useToast } from '@/shared/hooks/useToast';
import { DebtModal } from './components/DebtModal';
import { RecurringBillModal } from './components/RecurringBillModal';
import { addDebtInstallment, createDebt, deleteDebt, getDebts } from './services/debtRepo';
import {
  createRecurringBill,
  deleteRecurringBill,
  getRecurringBills,
  groupRecurringBills,
  markRecurringBillPaid,
  toggleRecurringBillActive,
} from './services/recurringRepo';

interface DebtsPageProps {
  initialSection?: 'debts' | 'recurring';
  wallets: Wallet[];
  categories: Category[];
  onDataChanged?: () => void;
}

export function DebtsPage({
  initialSection = 'debts',
  wallets,
  categories,
  onDataChanged,
}: DebtsPageProps) {
  const { scopeFilter } = useScope();
  const { showToast } = useToast();

  const [section, setSection] = useState<'debts' | 'recurring'>(initialSection);
  const [debtTab, setDebtTab] = useState<DebtType>('debt');
  const [debts, setDebts] = useState<Debt[]>([]);
  const [bills, setBills] = useState<RecurringBill[]>([]);
  const [debtModalOpen, setDebtModalOpen] = useState(false);
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [installmentId, setInstallmentId] = useState<string | null>(null);
  const [installmentAmount, setInstallmentAmount] = useState('');
  const [payingBillId, setPayingBillId] = useState<string | null>(null);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  const refresh = useCallback(async () => {
    const [d, b] = await Promise.all([
      getDebts(scopeFilter),
      getRecurringBills(scopeFilter),
    ]);
    setDebts(d);
    setBills(b);
  }, [scopeFilter]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const filteredDebts = useMemo(
    () => debts.filter((d) => d.type === debtTab),
    [debts, debtTab]
  );

  const groupedBills = useMemo(() => groupRecurringBills(bills), [bills]);

  const handlePayInstallment = async (debt: Debt) => {
    const amount = Number(installmentAmount.replace(/[^\d]/g, ''));
    if (!amount || amount <= 0) {
      showToast('Masukkan nominal cicilan yang valid.', 'warning');
      return;
    }
    await addDebtInstallment(debt.id, amount);
    setInstallmentId(null);
    setInstallmentAmount('');
    await refresh();
    showToast('Cicilan berhasil dicatat.', 'success');
  };

  const handlePayBill = async (bill: RecurringBill) => {
    if (payingBillId) return;
    setPayingBillId(bill.id);
    try {
      await markRecurringBillPaid(bill.id);
      await refresh();
      onDataChanged?.();
      showToast(`Tagihan ${bill.name} dibayar & dicatat ke transaksi.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal membayar tagihan.', 'error');
    } finally {
      setPayingBillId(null);
    }
  };

  const renderBillCard = (bill: RecurringBill) => {
    const diff = daysUntil(bill.next_due_date);
    const isH3orH1 = bill.is_active === 1 && diff <= 3;
    const isPaying = payingBillId === bill.id;

    return (
      <Card key={bill.id} className="flex flex-col gap-2.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-bold text-kasflow-navy">{bill.name}</p>
              <Badge variant={bill.scope === 'business' ? 'warning' : 'accent'}>
                {bill.scope === 'business' ? 'Usaha' : 'Pribadi'}
              </Badge>
              {isH3orH1 && (
                <Badge variant="danger">
                  {diff <= 0 ? 'Jatuh Tempo!' : `H-${diff}`}
                </Badge>
              )}
            </div>
            <p className="mt-1 text-xs text-kasflow-muted">
              Jatuh tempo: {formatDateShort(bill.next_due_date)}
            </p>
          </div>
          <p className="text-sm font-bold tabular-nums text-kasflow-navy">
            {formatRupiah(bill.amount)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {bill.is_active === 1 && (
            <Button
              type="button"
              disabled={payingBillId !== null}
              onClick={() => void handlePayBill(bill)}
              className="flex-1 min-h-[44px]"
            >
              <CheckCircle2 size={16} />
              <span>{isPaying ? 'Memproses...' : 'Bayar Sekarang'}</span>
            </Button>
          )}
          <button
            type="button"
            disabled={payingBillId !== null}
            onClick={async () => {
              await toggleRecurringBillActive(bill.id, bill.is_active === 0);
              await refresh();
            }}
            aria-label={bill.is_active === 1 ? 'Jeda tagihan' : 'Aktifkan tagihan'}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-kasflow-border text-kasflow-muted hover:bg-kasflow-surface disabled:opacity-50"
          >
            {bill.is_active === 1 ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button
            type="button"
            disabled={payingBillId !== null}
            onClick={async () => {
              await deleteRecurringBill(bill.id);
              await refresh();
              showToast('Tagihan rutin dihapus.', 'info');
            }}
            aria-label="Hapus tagihan"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-kasflow-border text-kasflow-danger hover:bg-red-50 disabled:opacity-50"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </Card>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <ScopeToggle />

      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-kasflow-border bg-white p-1">
        <button
          type="button"
          onClick={() => setSection('debts')}
          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold ${
            section === 'debts' ? 'bg-kasflow-accent text-white' : 'text-kasflow-muted'
          }`}
        >
          <HandCoins size={16} />
          <span>Utang & Piutang</span>
        </button>
        <button
          type="button"
          onClick={() => setSection('recurring')}
          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl text-xs font-semibold ${
            section === 'recurring' ? 'bg-kasflow-accent text-white' : 'text-kasflow-muted'
          }`}
        >
          <CalendarClock size={16} />
          <span>Tagihan Rutin</span>
        </button>
      </div>

      {section === 'debts' ? (
        <>
          <div className="flex items-center justify-between gap-2">
            <div className="grid flex-1 grid-cols-2 gap-1.5 rounded-xl border border-kasflow-border bg-white p-1">
              <button
                type="button"
                onClick={() => setDebtTab('debt')}
                className={`min-h-[40px] rounded-lg text-xs font-semibold ${
                  debtTab === 'debt' ? 'bg-kasflow-navy text-white' : 'text-kasflow-muted'
                }`}
              >
                Utang ({debts.filter((d) => d.type === 'debt').length})
              </button>
              <button
                type="button"
                onClick={() => setDebtTab('receivable')}
                className={`min-h-[40px] rounded-lg text-xs font-semibold ${
                  debtTab === 'receivable' ? 'bg-kasflow-navy text-white' : 'text-kasflow-muted'
                }`}
              >
                Piutang ({debts.filter((d) => d.type === 'receivable').length})
              </button>
            </div>
            <Button type="button" onClick={() => setDebtModalOpen(true)}>
              <Plus size={18} />
              <span>Catat</span>
            </Button>
          </div>

          {filteredDebts.length === 0 ? (
            <EmptyState
              icon={<HandCoins size={22} />}
              title={debtTab === 'debt' ? 'Belum ada catatan utang' : 'Belum ada catatan piutang'}
              description="Catat pinjaman atau piutang pihak ketiga beserta progres cicilannya."
            />
          ) : (
            <div className="flex flex-col gap-2.5">
              {filteredDebts.map((d) => {
                const remaining = Math.max(0, d.total_amount - d.paid_amount);
                return (
                  <Card key={d.id} className="flex flex-col gap-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-bold text-kasflow-navy">{d.person_name}</p>
                          <Badge variant={d.status === 'paid' ? 'emerald' : 'warning'}>
                            {d.status === 'paid' ? 'Lunas' : 'Belum Lunas'}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-xs text-kasflow-muted">
                          {d.due_date ? `Jatuh tempo: ${formatDateShort(d.due_date)}` : 'Tanpa jatuh tempo'}
                          {d.note ? ` · ${d.note}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteDebt(d.id);
                          await refresh();
                          showToast('Catatan dihapus.', 'info');
                        }}
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-kasflow-muted hover:bg-red-50 hover:text-kasflow-danger"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <ProgressBar value={d.paid_amount} max={d.total_amount} variant="goal" />

                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span className="text-kasflow-muted">
                        Terbayar {formatRupiah(d.paid_amount)} / {formatRupiah(d.total_amount)}
                      </span>
                      <span className="font-bold text-kasflow-navy">
                        Sisa {formatRupiah(remaining)}
                      </span>
                    </div>

                    {d.status === 'unpaid' && (
                      installmentId === d.id ? (
                        <div className="flex gap-2">
                          <input
                            type="number"
                            inputMode="numeric"
                            value={installmentAmount}
                            onChange={(e) => setInstallmentAmount(e.target.value)}
                            placeholder={`Maks ${remaining}`}
                            className="min-h-[44px] flex-1 rounded-xl border border-kasflow-border px-3 text-sm tabular-nums"
                          />
                          <Button type="button" onClick={() => handlePayInstallment(d)}>
                            Simpan
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => {
                            setInstallmentId(d.id);
                            setInstallmentAmount(String(remaining));
                          }}
                          className="min-h-[44px]"
                        >
                          + Catat Cicilan / Pelunasan
                        </Button>
                      )
                    )}
                  </Card>
                );
              })}
            </div>
          )}

          <DebtModal
            open={debtModalOpen}
            defaultScope={scopeFilter === 'business' ? 'business' : 'personal'}
            defaultType={debtTab}
            onClose={() => setDebtModalOpen(false)}
            onSave={async (input) => {
              await createDebt(input);
              await refresh();
              showToast('Catatan utang/piutang disimpan.', 'success');
            }}
          />
        </>
      ) : (
        <>
          <Button type="button" fullWidth onClick={() => setBillModalOpen(true)}>
            <Plus size={18} />
            <span>Tambah Tagihan Rutin</span>
          </Button>

          {bills.length === 0 ? (
            <EmptyState
              icon={<CalendarClock size={22} />}
              title="Belum ada tagihan rutin"
              description="Tambahkan listrik, WiFi, sewa, atau langganan dengan pengingat otomatis."
            />
          ) : (
            <div className="flex flex-col gap-4">
              {groupedBills.dueSoon.length > 0 && (
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-kasflow-danger">
                    Jatuh Tempo ≤ 7 Hari ({groupedBills.dueSoon.length})
                  </p>
                  {groupedBills.dueSoon.map(renderBillCard)}
                </div>
              )}
              {groupedBills.scheduled.length > 0 && (
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-kasflow-muted">
                    Terjadwal ({groupedBills.scheduled.length})
                  </p>
                  {groupedBills.scheduled.map(renderBillCard)}
                </div>
              )}
              {groupedBills.paused.length > 0 && (
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-kasflow-muted">
                    Dijeda ({groupedBills.paused.length})
                  </p>
                  {groupedBills.paused.map(renderBillCard)}
                </div>
              )}
            </div>
          )}

          <RecurringBillModal
            open={billModalOpen}
            wallets={wallets}
            categories={categories}
            defaultScope={scopeFilter === 'business' ? 'business' : 'personal'}
            onClose={() => setBillModalOpen(false)}
            onSave={async (input) => {
              await createRecurringBill(input);
              await refresh();
              showToast('Tagihan rutin ditambahkan.', 'success');
            }}
          />
        </>
      )}
    </div>
  );
}
