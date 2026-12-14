import fs from "node:fs";
import { databasePath, openDatabase } from "../src/lib/db";
import { migrate } from "../src/lib/migrate";
import { DEFAULT_SEED, seedDatabase } from "../src/lib/seed";

// Rebuilds the demo database from scratch so every run gives identical data.
const file = databasePath();
for (const suffix of ["", "-wal", "-shm"]) fs.rmSync(file + suffix, { force: true });

const seedArg = process.argv.find((a) => a.startsWith("--seed="));
const seed = seedArg ? Number(seedArg.split("=")[1]) : DEFAULT_SEED;

const db = openDatabase(file);
const applied = migrate(db);
const { checksum, counts } = seedDatabase(db, seed);
db.close();

console.log(`Migrations: ${applied.join(", ")}`);
console.log(`Seed ${seed} -> checksum ${checksum}`);
console.table(counts);
console.log(`Wrote ${file} (synthetic demo data)`);
