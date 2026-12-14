import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

export type Db = Database.Database;

export const PROJECT_ROOT = process.cwd();
export const DEFAULT_DB_PATH = path.join(PROJECT_ROOT, "data", "techstore-demo.db");

export function databasePath(): string {
  return process.env.DATABASE_PATH ?? DEFAULT_DB_PATH;
}

/** Opens (and creates if needed) a writable database. Used by scripts and tests. */
export function openDatabase(file: string = databasePath()): Db {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma("foreign_keys = ON");
  return db;
}

let readOnly: Db | null = null;

/** Read-only connection for the web app. Returns null when the database has not been seeded yet. */
export function getReadOnlyDb(): Db | null {
  if (readOnly) return readOnly;
  const file = databasePath();
  // The database is created at runtime by the seed script, so it is not traced into the build.
  if (!fs.existsSync(/*turbopackIgnore: true*/ file)) return null;
  readOnly = new Database(file, { readonly: true, fileMustExist: true });
  return readOnly;
}
