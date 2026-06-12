import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = path.resolve(process.cwd(), 'data.db');

let db: Database.Database;

export function getDb(): Database.Database {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.exec(`
      CREATE TABLE IF NOT EXISTS apps (
        id TEXT PRIMARY KEY,
        secret TEXT NOT NULL,
        desc TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `);
  }
  return db;
}

export interface AppRecord {
  id: string;
  secret: string;
  desc: string;
  created_at: string;
}

export function upsertApp(id: string, secret: string, desc: string): AppRecord {
  const db = getDb();
  db.prepare(`
    INSERT INTO apps (id, secret, desc)
    VALUES (?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET secret = excluded.secret, desc = excluded.desc
  `).run(id, secret, desc);
  return db.prepare<string, AppRecord>('SELECT * FROM apps WHERE id = ?').get(id)!;
}

export function getApp(id: string): AppRecord | undefined {
  return getDb().prepare<string, AppRecord>('SELECT * FROM apps WHERE id = ?').get(id);
}
