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

  // 1. Validasi seluruh tabel & baris dulu SEBELUM mengubah database
  const validatedData = new Map<TableName, Record<string, unknown>[]>();
  const tablesToRestore: TableName[] = [];

  for (const table of TABLE_NAMES) {
    const rawTable = tables[table];
    if (rawTable === undefined) {
      // Tabel opsional tidak ada di backup lama: biarkan data lokal tetap utuh
      continue;
    }
    if (!Array.isArray(rawTable)) {
      throw new Error(`Struktur tabel "${table}" harus berupa array.`);
    }

    const rows: Record<string, unknown>[] = [];
    for (const row of rawTable) {
      if (!row || typeof row !== 'object' || typeof (row as { id?: unknown }).id !== 'string' || !(row as { id: string }).id.trim()) {
        throw new Error(`Data pada tabel "${table}" tidak memiliki kolom id yang valid.`);
      }
      rows.push(row as Record<string, unknown>);
    }

    validatedData.set(table, rows);
    tablesToRestore.push(table);
  }

  // 2. Snapshot data lama untuk rollback jika penulisan gagal
  const snapshots = new Map<TableName, Record<string, unknown>[]>();
  for (const table of tablesToRestore) {
    const existing = await dbClient.getAll<Record<string, unknown>>(table);
    snapshots.set(table, existing);
  }

  const restoredCounts = {} as Record<TableName, number>;
  for (const table of TABLE_NAMES) {
    restoredCounts[table] = 0;
  }

  try {
    for (const table of tablesToRestore) {
      const rows = validatedData.get(table) ?? [];
      await dbClient.clearTable(table);
      for (const row of rows) {
        await dbClient.upsert(table, row);
      }
      restoredCounts[table] = rows.length;
    }
  } catch (err) {
    // Rollback ke kondisi sebelum restore
    for (const [table, oldRows] of snapshots.entries()) {
      try {
        await dbClient.clearTable(table);
        for (const row of oldRows) {
          await dbClient.upsert(table, row);
        }
      } catch {
        // Biarkan error asli yang dilempar ke atas
      }
    }
    throw err instanceof Error
      ? new Error(`Restore gagal dan data lama dipulihkan: ${err.message}`)
      : new Error('Restore gagal dan data lama dipulihkan.');
  }

  return { restoredCounts };
}
