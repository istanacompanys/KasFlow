import * as XLSX from 'xlsx';
import type { TransactionWithDetails } from '@/core/types/transaction';
import { toLocalDateString } from '@/core/utils/date';

function mapRows(transactions: TransactionWithDetails[]) {
  return transactions.map((tx) => ({
    Tanggal: tx.date.slice(0, 10),
    Waktu: tx.date.includes('T') ? tx.date.slice(11, 16) : '',
    Jenis:
      tx.type === 'income' ? 'Pemasukan' : tx.type === 'expense' ? 'Pengeluaran' : 'Transfer',
    Scope: tx.wallet_scope === 'business' ? 'Usaha' : 'Pribadi',
    Dompet: tx.wallet_name,
    Tujuan_atau_Kategori:
      tx.type === 'transfer' ? tx.to_wallet_name ?? '-' : tx.category_name ?? '-',
    Nominal: tx.amount,
    Lintas_Scope:
      tx.cross_scope_tag === 'prive'
        ? 'Prive'
        : tx.cross_scope_tag === 'setor_modal'
          ? 'Setor Modal'
          : '-',
    Catatan: tx.note ?? '',
  }));
}

export function exportTransactionsCsv(transactions: TransactionWithDetails[]): void {
  const rows = mapRows(transactions);
  const headers = [
    'Tanggal',
    'Waktu',
    'Jenis',
    'Scope',
    'Dompet',
    'Tujuan_atau_Kategori',
    'Nominal',
    'Lintas_Scope',
    'Catatan',
  ];

  const escapeCsv = (val: unknown) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.join(','),
    ...rows.map((r) =>
      headers.map((h) => escapeCsv(r[h as keyof typeof r])).join(',')
    ),
  ];

  const blob = new Blob(['\uFEFF' + lines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kasflow-laporan-${toLocalDateString()}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportTransactionsXlsx(transactions: TransactionWithDetails[]): void {
  const rows = mapRows(transactions);
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Transaksi KasFlow');
  XLSX.writeFile(workbook, `kasflow-laporan-${toLocalDateString()}.xlsx`);
}
