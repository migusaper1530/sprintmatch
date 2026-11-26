import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

export function openDatabase(path) {
  if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL, demo INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS projects (id TEXT PRIMARY KEY, body TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS invites (token TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), expires INTEGER NOT NULL, revoked INTEGER NOT NULL DEFAULT 0);
  `);
  return {
    raw: db,
    getProject: (key) => {
      const r = db.prepare("SELECT body FROM projects WHERE id = ?").get(key);
      return r ? JSON.parse(r.body) : null;
    },
    saveProject: (p) =>
      db
        .prepare(
          "INSERT INTO projects (id, body) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET body=excluded.body",
        )
        .run(p.id, JSON.stringify(p)),
    projectsFor: (uid) =>
      db
        .prepare("SELECT body FROM projects")
        .all()
        .map((r) => JSON.parse(r.body))
        .filter((p) => p.members.some((m) => m.userId === uid)),
    close: () => db.close(),
  };
}
