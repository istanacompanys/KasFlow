import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { ScopeFilter } from '@/core/types/common';
import type { TransactionWithDetails } from '@/core/types/transaction';
import { formatRupiah } from '@/core/utils/currency';
import { formatDateShort, toLocalDateString } from '@/core/utils/date';

export function exportReportPdf(
  transactions: TransactionWithDetails[],
  scopeFilter: ScopeFilter
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const scopeLabel =
    scopeFilter === 'all' ? 'Semua (Pribadi & Usaha)' : scopeFilter === 'business' ? 'Usaha' : 'Pribadi';

  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + t.amount, 0);
  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);
  const netCashflow = totalIncome - totalExpense;

  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text('Laporan Keuangan KasFlow', 14, 18);

  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(`Scope: ${scopeLabel}   |   Tanggal Cetak: ${formatDateShort(toLocalDateString())}`, 14, 25);

  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `Total Pemasukan: ${formatRupiah(totalIncome)}   |   Total Pengeluaran: ${formatRupiah(totalExpense)}   |   Selisih: ${formatRupiah(netCashflow)}`,
    14,
    32
  );

  const tableRows = transactions.map((tx) => [
    formatDateShort(tx.date),
    tx.type === 'income' ? 'Masuk' : tx.type === 'expense' ? 'Keluar' : 'Transfer',
    tx.wallet_name,
    tx.type === 'transfer' ? tx.to_wallet_name ?? '-' : tx.category_name ?? '-',
    formatRupiah(tx.amount),
    tx.note ?? '-',
  ]);

  autoTable(doc, {
    startY: 38,
    head: [['Tanggal', 'Jenis', 'Dompet', 'Kategori / Tujuan', 'Nominal', 'Catatan']],
    body: tableRows,
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [15, 23, 42], textColor: 255 },
    alternateRowStyles: { fillColor: [241, 245, 249] },
  });

  doc.save(`kasflow-laporan-${toLocalDateString()}.pdf`);
}
