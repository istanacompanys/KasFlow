import { APP_CONFIG } from '@/core/constants/appConfig';
import { dbClient } from '@/core/db/client';
import { TABLE_NAMES, type TableName } from '@/core/db/migrations';
import { toLocalDateString, toLocalISOString } from '@/core/utils/date';

export interface KasFlowBackupPayload {
  app: 'KasFlow';
  schema_version: number;
  exported_at: string;
  tables: Record<TableName, Record<string, unknown>[]>;
}

export async function buildBackupPayload(): Promise<KasFlowBackupPayload> {
  const entries = await Promise.all(
    TABLE_NAMES.map(async (table) => {
      const rows = await dbClient.getAll<Record<string, unknown>>(table);
      return [table, rows] as const;
    })
  );

  const tables = Object.fromEntries(entries) as Record<TableName, Record<string, unknown>[]>;

  return {
    app: 'KasFlow',
    schema_version: APP_CONFIG.DB_VERSION,
    exported_at: toLocalISOString(),
    tables,
  };
}

export async function exportBackupJson(): Promise<void> {
  const payload = await buildBackupPayload();
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = `kasflow-backup-${toLocalDateString()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
