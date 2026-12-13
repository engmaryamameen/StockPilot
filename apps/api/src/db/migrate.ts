import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { pool } from "../shared/db.js";

const migration = "001_initial";
const sql = await readFile(
  fileURLToPath(new URL("./migrations/001_initial.sql", import.meta.url)),
  "utf8",
);
const client = await pool.connect();
try {
  await client.query("BEGIN");
  await client.query(
    "CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())",
  );
  const applied = await client.query(
    "SELECT 1 FROM schema_migrations WHERE name=$1",
    [migration],
  );
  if (!applied.rowCount) {
    await client.query(sql);
    await client.query("INSERT INTO schema_migrations(name) VALUES($1)", [
      migration,
    ]);
    console.log(`Applied ${migration}`);
  } else {
    console.log("Database already up to date");
  }
  await client.query("COMMIT");
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  client.release();
  await pool.end();
}
