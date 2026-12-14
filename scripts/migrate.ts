import { databasePath, openDatabase } from "../src/lib/db";
import { migrate } from "../src/lib/migrate";

const db = openDatabase();
const ran = migrate(db);
console.log(ran.length ? `Applied: ${ran.join(", ")}` : "Database is up to date.");
console.log(`Database: ${databasePath()}`);
db.close();
