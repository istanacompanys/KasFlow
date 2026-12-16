import { dbClient } from '@/core/db/client';
import { TABLE_NAMES, type TableName } from '@/core/db/migrations';

const REQUIRED_TABLES: TableName[] = ['wallets', 'categories', 'transactions', 'budgets'];

export interface RestoreSummary {
  restoredCounts: Record<TableName, number>;
}

export async function restoreBackupJson(rawJson: string): Promise<RestoreSummary> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('File bukan JSON yang valid.');
  }

  if (
    !parsed ||
    typeof parsed !== 'object' ||
    (parsed as { app?: string }).app !== 'KasFlow' ||
    typeof (parsed as { tables?: unknown }).tables !== 'object' ||
    (parsed as { tables?: unknown }).tables === null
  ) {
    throw new Error('Format backup KasFlow tidak valid atau rusak.');
  }

  const tables = (parsed as { tables: Record<string, unknown> }).tables;

  for (const reqTable of REQUIRED_TABLES) {
    if (!Array.isArray(tables[reqTable])) {
      throw new Error(`Struktur tabel "${reqTable}" tidak ditemukan di file backup.`);
    }
  }

  const restoredCounts = {} as Record<TableName, number>;

  for (const table of TABLE_NAMES) {
    const rows = Array.isArray(tables[table])
      ? (tables[table] as Record<string, unknown>[])
      : [];

    for (const row of rows) {
      if (!row || typeof row !== 'object' || !('id' in row)) {
        throw new Error(`Data pada tabel "${table}" tidak memiliki kolom id yang valid.`);
      }
    }

    await dbClient.clearTable(table);
    for (const row of rows) {
      await dbClient.upsert(table, row);
    }
    restoredCounts[table] = rows.length;
  }

  return { restoredCounts };
}
