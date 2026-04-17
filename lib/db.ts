import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.resolve(process.cwd(), "data", "sessions.db");

export interface SessionRow {
  id: string;
  name: string;
  created_at: number;
  updated_at: number;
  data: string;
}

export interface SessionMeta {
  id: string;
  name: string;
  created_at: number;
  updated_at: number;
}

const db = new Database(DB_PATH);

db.exec(`
  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    data TEXT NOT NULL
  );
`);

export function listSessions(): SessionMeta[] {
  const stmt = db.prepare(
    `SELECT id, name, created_at, updated_at FROM sessions ORDER BY updated_at DESC`
  );
  return stmt.all() as SessionMeta[];
}

export function getSession(id: string): SessionRow | null {
  const stmt = db.prepare(`SELECT * FROM sessions WHERE id = ?`);
  return (stmt.get(id) as SessionRow | undefined) || null;
}

export function createSession(id: string, name: string, data: string): void {
  const now = Date.now();
  const stmt = db.prepare(
    `INSERT INTO sessions (id, name, created_at, updated_at, data) VALUES (?, ?, ?, ?, ?)`
  );
  stmt.run(id, name, now, now, data);
}

export function updateSession(id: string, data: string): void {
  const now = Date.now();
  const stmt = db.prepare(
    `UPDATE sessions SET updated_at = ?, data = ? WHERE id = ?`
  );
  stmt.run(now, data, id);
}

export function deleteSession(id: string): void {
  const stmt = db.prepare(`DELETE FROM sessions WHERE id = ?`);
  stmt.run(id);
}
