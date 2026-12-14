import fs from "node:fs";
import path from "node:path";
import type { Db } from "./db";

export const MIGRATIONS_DIR = path.join(process.cwd(), "db", "migrations");

/** Applies every db/migrations/NNN_name.sql file that has not run yet, in order, each in a transaction. */
export function migrate(db: Db): string[] {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version    TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);

  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => /^\d{3}_[a-z0-9_]+\.sql$/.test(f))
    .sort();

  const applied = new Set(
    db.prepare("SELECT version FROM schema_migrations").pluck().all() as string[],
  );

  const ran: string[] = [];
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");
    db.transaction(() => {
      db.exec(sql);
      db.prepare("INSERT INTO schema_migrations (version) VALUES (?)").run(file);
    })();
    ran.push(file);
  }
  return ran;
}
