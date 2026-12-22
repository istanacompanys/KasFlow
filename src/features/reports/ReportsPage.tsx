import { useState } from 'react';
import {
  ChevronRight,
  FileSpreadsheet,
  FileText,
  FileUp,
  Gauge,
  HandCoins,
  Target,
} from 'lucide-react';
import type { Category } from '@/core/types/category';
import type { SubView } from '@/core/types/common';
import type { TransactionWithDetails } from '@/core/types/transaction';
import type { Wallet } from '@/core/types/wallet';
import { BackupPanel } from '@/features/backup/components/BackupPanel';
import { StatementImportModal } from '@/features/ocr/components/StatementImportModal';
import { SecurityPanel } from '@/features/security/components/SecurityPanel';
import { ScopeToggle } from '@/shared/components/layout/ScopeToggle';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { useScope } from '@/shared/hooks/useScope';
import { useToast } from '@/shared/hooks/useToast';
import { CategoryChart } from './components/CategoryChart';
import { TrendChart } from './components/TrendChart';
import { exportTransactionsCsv, exportTransactionsXlsx } from './services/exportCsv';
import { exportReportPdf } from './services/exportPdf';

interface ReportsPageProps {
  transactions: TransactionWithDetails[];
  wallets: Wallet[];
  categories: Category[];
  onNavigateSubView: (subView: Exclude<SubView, null>) => void;
  onRestored: () => void;
  onLockNow: () => void;
}

export function ReportsPage({
  transactions,
  wallets,
  categories,
  onNavigateSubView,
  onRestored,
  onLockNow,
}: ReportsPageProps) {
  const { scopeFilter } = useScope();
  const { showToast } = useToast();
  const [importOpen, setImportOpen] = useState(false);

  const handleExportCsv = () => {
    exportTransactionsCsv(transactions);
    showToast('Laporan CSV berhasil diekspor.', 'success');
  };

  const handleExportXlsx = () => {
    exportTransactionsXlsx(transactions);
    showToast('Laporan Excel (.xlsx) berhasil diekspor.', 'success');
  };

  const handleExportPdf = () => {
    exportReportPdf(transactions, scopeFilter);
    showToast('Laporan PDF berhasil dibuat.', 'success');
  };

  return (
    <div className="flex flex-col gap-3">
      <ScopeToggle />

      <CategoryChart transactions={transactions} />
      <TrendChart transactions={transactions} />

      <Card className="flex flex-col gap-2">
        <h3 className="text-sm font-bold text-kasflow-navy">Modul Perencanaan & Kewajiban</h3>
        {[
          {
            id: 'budgets' as const,
            label: 'Limit Budget (Harian / Bulanan / Tahunan)',
            icon: Gauge,
          },
          {
            id: 'goals' as const,
            label: 'Target Tabungan (Goals)',
            icon: Target,
          },
          {
            id: 'debts' as const,
            label: 'Utang, Piutang & Tagihan Rutin',
            icon: HandCoins,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigateSubView(item.id)}
              className="flex min-h-[48px] items-center justify-between rounded-xl border border-kasflow-border px-3 py-2 text-left hover:bg-kasflow-surface"
            >
              <div className="flex items-center gap-2.5">
                <Icon size={18} className="text-kasflow-accent" />
                <span className="text-sm font-semibold text-kasflow-navy">{item.label}</span>
              </div>
              <ChevronRight size={16} className="text-kasflow-muted" />
            </button>
          );
        })}
      </Card>

      <SecurityPanel onLockNow={onLockNow} />

      <Card className="flex flex-col gap-2.5">
        <div>
          <h3 className="text-sm font-bold text-kasflow-navy">Impor & Otomatisasi</h3>
          <p className="mt-0.5 text-xs text-kasflow-muted">
            Impor mutasi bank manual dari file E-Statement CSV tanpa kredensial login bank.
          </p>
        </div>
        <Button type="button" variant="secondary" fullWidth onClick={() => setImportOpen(true)}>
          <FileUp size={16} />
          <span>Impor E-Statement (CSV)</span>
        </Button>
      </Card>

      <Card className="flex flex-col gap-2.5">
        <div>
          <h3 className="text-sm font-bold text-kasflow-navy">Ekspor Laporan</h3>
          <p className="mt-0.5 text-xs text-kasflow-muted">
            Unduh mutasi transaksi terfilter ke format CSV, Excel, atau PDF siap cetak.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <Button type="button" variant="secondary" onClick={handleExportCsv}>
            <FileText size={16} />
            <span>CSV</span>
          </Button>
          <Button type="button" variant="secondary" onClick={handleExportXlsx}>
            <FileSpreadsheet size={16} />
            <span>Excel</span>
          </Button>
          <Button type="button" variant="secondary" onClick={handleExportPdf}>
            <FileText size={16} />
            <span>PDF</span>
          </Button>
        </div>
      </Card>

      <BackupPanel onRestored={onRestored} />

      <StatementImportModal
        open={importOpen}
        wallets={wallets}
        categories={categories}
        onClose={() => setImportOpen(false)}
        onImported={onRestored}
      />
    </div>
  );
}
