import { get, set } from 'idb-keyval';
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import { MIGRATION_001_ID, MIGRATION_001_SQL } from './migrations/001_initial';
import { seedDefaults } from './seed';

const IDB_DB_KEY = 'novelstudio-sqlite-db-v1';

let sqlModulePromise: Promise<SqlJsStatic> | null = null;
let dbInstance: Database | null = null;
let persistTimer: number | null = null;

function getSqlModule(wasmPath?: string): Promise<SqlJsStatic> {
  if (!sqlModulePromise) {
    sqlModulePromise = initSqlJs({
      locateFile: (file) => wasmPath ?? `/${file}`,
    });
  }
  return sqlModulePromise;
}

export function runMigrations(db: Database): void {
  db.run('PRAGMA foreign_keys = ON;');
  db.run(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);

  const stmt = db.prepare('SELECT id FROM schema_migrations WHERE id = ?');
  stmt.bind([MIGRATION_001_ID]);
  const alreadyApplied = stmt.step();
  stmt.free();

  if (!alreadyApplied) {
    db.run(MIGRATION_001_SQL);
    const now = new Date().toISOString();
    const insertStmt = db.prepare(
      'INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)'
    );
    insertStmt.run([MIGRATION_001_ID, now]);
    insertStmt.free();
  }
}

export async function initDatabase(options?: {
  wasmPath?: string;
  inMemoryOnly?: boolean;
}): Promise<Database> {
  if (dbInstance && !options?.inMemoryOnly) {
    return dbInstance;
  }

  const SQL = await getSqlModule(options?.wasmPath);
  let savedBytes: Uint8Array | undefined;

  if (!options?.inMemoryOnly && typeof indexedDB !== 'undefined') {
    savedBytes = await get<Uint8Array>(IDB_DB_KEY);
  }

  const db = savedBytes ? new SQL.Database(savedBytes) : new SQL.Database();
  runMigrations(db);
  seedDefaults(db);

  if (!options?.inMemoryOnly) {
    dbInstance = db;
    await persistDatabaseNow();
  }

  return db;
}

export async function persistDatabaseNow(): Promise<void> {
  if (!dbInstance || typeof indexedDB === 'undefined') return;
  const data = dbInstance.export();
  await set(IDB_DB_KEY, data);
}

export function schedulePersist(): void {
  if (typeof window === 'undefined') return;
  if (persistTimer !== null) {
    window.clearTimeout(persistTimer);
  }
  persistTimer = window.setTimeout(() => {
    void persistDatabaseNow();
    persistTimer = null;
  }, 250);
}

export function getDatabase(): Database {
  if (!dbInstance) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return dbInstance;
}
