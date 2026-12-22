export interface ParsedStatementRow {
  id: string;
  date: string; // YYYY-MM-DD
  description: string;
  amount: number;
  type: 'income' | 'expense';
  selected: boolean;
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeDate(raw: string): string | null {
  const cleaned = raw.trim().replace(/['"]/g, '');
  if (!cleaned) return null;

  // YYYY-MM-DD
  const isoMatch = cleaned.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const idMatch = cleaned.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (idMatch) {
    const [, d, m, y] = idMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  return null;
}

function parseAmount(raw: string): number {
  const cleaned = raw
    .trim()
    .replace(/rp/gi, '')
    .replace(/\s+/g, '')
    .replace(/[^\d.,-]/g, '');

  if (!cleaned) return 0;

  // Format Indonesia: 1.250.000,50 -> 1250000.50
  if (cleaned.includes('.') && cleaned.includes(',')) {
    if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
      return Number(cleaned.replace(/\./g, '').replace(',', '.')) || 0;
    }
    return Number(cleaned.replace(/,/g, '')) || 0;
  }

  if (cleaned.includes(',')) {
    const parts = cleaned.split(',');
    if (parts[parts.length - 1].length === 2) {
      return Number(cleaned.replace(',', '.')) || 0;
    }
    return Number(cleaned.replace(/,/g, '')) || 0;
  }

  if (cleaned.includes('.')) {
    const parts = cleaned.split('.');
    if (parts.length > 2 || parts[parts.length - 1].length === 3) {
      return Number(cleaned.replace(/\./g, '')) || 0;
    }
  }

  return Number(cleaned) || 0;
}

function findColumnIndex(headers: string[], keywords: string[]): number {
  return headers.findIndex((h) => keywords.some((kw) => h.includes(kw)));
}

export function parseStatementCsv(csvText: string): ParsedStatementRow[] {
  const lines = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    throw new Error('File CSV kosong atau tidak memiliki baris data.');
  }

  const firstLine = lines[0];
  const delimiter =
    (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ';' : ',';

  const headerIdx = lines.findIndex((line) => {
    const lower = line.toLowerCase();
    return (
      (lower.includes('tanggal') || lower.includes('date')) &&
      (lower.includes('nominal') ||
        lower.includes('jumlah') ||
        lower.includes('amount') ||
        lower.includes('debit') ||
        lower.includes('kredit') ||
        lower.includes('credit'))
    );
  });

  if (headerIdx === -1) {
    throw new Error(
      'Header kolom CSV tidak dikenali. Pastikan ada kolom Tanggal dan Nominal/Debit/Kredit.'
    );
  }

  const headers = splitCsvLine(lines[headerIdx], delimiter).map((h) => h.toLowerCase());
  const dateCol = findColumnIndex(headers, ['tanggal', 'date', 'tgl']);
  const descCol = findColumnIndex(headers, [
    'keterangan',
    'deskripsi',
    'catatan',
    'description',
    'uraian',
    'memo',
    'note',
  ]);
  const amountCol = findColumnIndex(headers, ['nominal', 'jumlah', 'amount', 'mutasi']);
  const debitCol = findColumnIndex(headers, ['debit', 'keluar', 'db']);
  const creditCol = findColumnIndex(headers, ['kredit', 'credit', 'masuk', 'cr']);
  const typeCol = findColumnIndex(headers, ['jenis', 'tipe', 'type', 'dc', 'd/c']);

  const parsed: ParsedStatementRow[] = [];

  for (let i = headerIdx + 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i], delimiter);
    const date = dateCol >= 0 ? normalizeDate(cols[dateCol] ?? '') : null;
    if (!date) continue;

    let amount = 0;
    let type: 'income' | 'expense' = 'expense';

    if (debitCol >= 0 || creditCol >= 0) {
      const debitVal = debitCol >= 0 ? Math.abs(parseAmount(cols[debitCol] ?? '')) : 0;
      const creditVal = creditCol >= 0 ? Math.abs(parseAmount(cols[creditCol] ?? '')) : 0;

      if (creditVal > 0) {
        amount = creditVal;
        type = 'income';
      } else if (debitVal > 0) {
        amount = debitVal;
        type = 'expense';
      }
    } else if (amountCol >= 0) {
      const rawVal = parseAmount(cols[amountCol] ?? '');
      amount = Math.abs(rawVal);

      const typeHint = typeCol >= 0 ? (cols[typeCol] ?? '').toLowerCase() : '';
      if (typeHint.includes('cr') || typeHint.includes('kredit') || typeHint.includes('masuk') || typeHint.includes('income')) {
        type = 'income';
      } else if (typeHint.includes('db') || typeHint.includes('debit') || typeHint.includes('keluar') || typeHint.includes('expense')) {
        type = 'expense';
      } else {
        type = rawVal >= 0 ? 'income' : 'expense';
      }
    }

    if (amount <= 0) continue;

    const description =
      descCol >= 0 && cols[descCol] ? cols[descCol].replace(/^"|"$/g, '').trim() : 'Mutasi E-Statement';

    parsed.push({
      id: `stmt_${i}_${date}`,
      date,
      description,
      amount: Math.round(amount),
      type,
      selected: true,
    });
  }

  if (parsed.length === 0) {
    throw new Error('Tidak ada baris transaksi valid yang berhasil dibaca dari CSV.');
  }

  return parsed;
}
