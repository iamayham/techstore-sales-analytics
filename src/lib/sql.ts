import fs from "node:fs";
import path from "node:path";

const QUERIES_DIR = path.join(process.cwd(), "db", "queries");
const cache = new Map<string, string>();

/** Loads a named query from db/queries. Metrics live in these .sql files, not in TypeScript. */
export function loadSql(name: string): string {
  let sql = cache.get(name);
  if (!sql) {
    sql = fs.readFileSync(path.join(QUERIES_DIR, `${name}.sql`), "utf8");
    cache.set(name, sql);
  }
  return sql;
}
