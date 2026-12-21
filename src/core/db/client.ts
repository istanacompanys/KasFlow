import { Capacitor } from '@capacitor/core';
import {
  CapacitorSQLite,
  SQLiteConnection,
  type SQLiteDBConnection,
} from '@capacitor-community/sqlite';
import { APP_CONFIG } from '../constants/appConfig';
import { SCHEMA_STATEMENTS, TABLE_NAMES, type TableName } from './migrations';

const IDB_NAME = `${APP_CONFIG.DB_NAME}_idb`;
const IDB_VERSION = APP_CONFIG.DB_VERSION;

class DatabaseClient {
  private sqlite: SQLiteConnection | null = null;
  private nativeDb: SQLiteDBConnection | null = null;
  private idb: IDBDatabase | null = null;
  private initPromise: Promise<void> | null = null;
  private writeQueue: Promise<unknown> = Promise.resolve();
  private isNative = Capacitor.isNativePlatform();

  async init(): Promise<void> {
    if (this.initPromise) return this.initPromise;
    this.initPromise = this.doInit().catch((err) => {
      // Reset agar percobaan ulang (retry) bisa dijalankan kembali
      this.initPromise = null;
      throw err;
    });
    return this.initPromise;
  }

  /**
   * Menjalankan operasi baca-ubah-tulis secara berurutan (serial)
   * agar dua operasi bersamaan tidak saling menimpa saldo/data.
   */
  withWriteLock<T>(operation: () => Promise<T>): Promise<T> {
    const next = this.writeQueue.then(operation, operation);
    this.writeQueue = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }

  private async doInit(): Promise<void> {
    if (this.isNative) {
      this.sqlite = new SQLiteConnection(CapacitorSQLite);
      const ret = await this.sqlite.checkConnectionsConsistency();
      const isConn = (await this.sqlite.isConnection(APP_CONFIG.DB_NAME, false)).result;

      if (ret.result && isConn) {
        this.nativeDb = await this.sqlite.retrieveConnection(APP_CONFIG.DB_NAME, false);
      } else {
        this.nativeDb = await this.sqlite.createConnection(
          APP_CONFIG.DB_NAME,
          false,
          'no-encryption',
          APP_CONFIG.DB_VERSION,
          false
        );
      }

      await this.nativeDb.open();
      for (const stmt of SCHEMA_STATEMENTS) {
        await this.nativeDb.execute(stmt);
      }
      await this.nativeDb.run(
        `INSERT OR REPLACE INTO _meta (key, value) VALUES (?, ?)`,
        ['schema_version', String(APP_CONFIG.DB_VERSION)]
      );
    } else {
      this.idb = await this.openIndexedDB();
    }
  }

  private openIndexedDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(IDB_NAME, IDB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        for (const table of TABLE_NAMES) {
          if (!db.objectStoreNames.contains(table)) {
            db.createObjectStore(table, { keyPath: 'id' });
          }
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async getAll<T>(table: TableName): Promise<T[]> {
    await this.init();
    if (this.isNative && this.nativeDb) {
      const res = await this.nativeDb.query(`SELECT * FROM ${table}`);
      return (res.values ?? []) as T[];
    }
    return this.idbGetAll<T>(table);
  }

  async getById<T>(table: TableName, id: string): Promise<T | null> {
    await this.init();
    if (this.isNative && this.nativeDb) {
      const res = await this.nativeDb.query(`SELECT * FROM ${table} WHERE id = ? LIMIT 1`, [id]);
      const rows = (res.values ?? []) as T[];
      return rows[0] ?? null;
    }
    return this.idbGetById<T>(table, id);
  }

  async insert<T extends Record<string, unknown>>(table: TableName, row: T): Promise<void> {
    await this.init();
    if (this.isNative && this.nativeDb) {
      const keys = Object.keys(row);
      const placeholders = keys.map(() => '?').join(', ');
      const values = keys.map((k) => (row[k] === undefined ? null : row[k]));
      await this.nativeDb.run(
        `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${placeholders})`,
        values
      );
      return;
    }
    await this.idbPut(table, row);
  }

  async upsert<T extends Record<string, unknown>>(table: TableName, row: T): Promise<void> {
    await this.init();
    if (this.isNative && this.nativeDb) {
      const keys = Object.keys(row);
      const placeholders = keys.map(() => '?').join(', ');
      const values = keys.map((k) => (row[k] === undefined ? null : row[k]));
      await this.nativeDb.run(
        `INSERT OR REPLACE INTO ${table} (${keys.join(', ')}) VALUES (${placeholders})`,
        values
      );
      return;
    }
    await this.idbPut(table, row);
  }

  async update<T extends Record<string, unknown>>(
    table: TableName,
    id: string,
    patch: Partial<T>
  ): Promise<void> {
    await this.init();
    const keys = Object.keys(patch).filter((k) => k !== 'id' && patch[k] !== undefined);
    if (keys.length === 0) return;

    if (this.isNative && this.nativeDb) {
      const setClause = keys.map((k) => `${k} = ?`).join(', ');
      const values = [...keys.map((k) => patch[k] ?? null), id];
      await this.nativeDb.run(`UPDATE ${table} SET ${setClause} WHERE id = ?`, values);
      return;
    }

    const existing = await this.idbGetById<T>(table, id);
    if (!existing) return;
    await this.idbPut(table, { ...existing, ...patch, id });
  }

  async remove(table: TableName, id: string): Promise<void> {
    await this.init();
    if (this.isNative && this.nativeDb) {
      await this.nativeDb.run(`DELETE FROM ${table} WHERE id = ?`, [id]);
      return;
    }
    await this.idbDelete(table, id);
  }

  async clearTable(table: TableName): Promise<void> {
    await this.init();
    if (this.isNative && this.nativeDb) {
      await this.nativeDb.run(`DELETE FROM ${table}`);
      return;
    }
    await this.idbClear(table);
  }

  async queryNative<T>(sql: string, params: unknown[] = []): Promise<T[]> {
    await this.init();
    if (!this.isNative || !this.nativeDb) {
      throw new Error('queryNative is only available on native SQLite');
    }
    const res = await this.nativeDb.query(sql, params);
    return (res.values ?? []) as T[];
  }

  // --- IndexedDB helpers ---

  private idbGetAll<T>(table: TableName): Promise<T[]> {
    return new Promise((resolve, reject) => {
      if (!this.idb) return resolve([]);
      const tx = this.idb.transaction(table, 'readonly');
      const store = tx.objectStore(table);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result ?? []) as T[]);
      req.onerror = () => reject(req.error);
    });
  }

  private idbGetById<T>(table: TableName, id: string): Promise<T | null> {
    return new Promise((resolve, reject) => {
      if (!this.idb) return resolve(null);
      const tx = this.idb.transaction(table, 'readonly');
      const store = tx.objectStore(table);
      const req = store.get(id);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => reject(req.error);
    });
  }

  private idbPut(table: TableName, row: Record<string, unknown>): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.idb) return resolve();
      const tx = this.idb.transaction(table, 'readwrite');
      const store = tx.objectStore(table);
      store.put(row);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  private idbDelete(table: TableName, id: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.idb) return resolve();
      const tx = this.idb.transaction(table, 'readwrite');
      const store = tx.objectStore(table);
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  private idbClear(table: TableName): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.idb) return resolve();
      const tx = this.idb.transaction(table, 'readwrite');
      const store = tx.objectStore(table);
      store.clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }
}

export const dbClient = new DatabaseClient();
