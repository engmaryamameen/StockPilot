import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { pool } from "../shared/db.js";

const migrationsDirectory = fileURLToPath(
  new URL("./migrations/", import.meta.url),
);
const migrations = (await readdir(migrationsDirectory))
  .filter((name) => /^\d+_[a-z_]+\.sql$/.test(name))
  .sort();
const client = await pool.connect();
try {
  await client.query(
    "CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())",
  );
  for (const filename of migrations) {
    const migration = filename.slice(0, -4);
    await client.query("BEGIN");
    try {
      const applied = await client.query(
        "SELECT 1 FROM schema_migrations WHERE name=$1",
        [migration],
      );
      if (!applied.rowCount) {
        await client.query(
          await readFile(`${migrationsDirectory}/${filename}`, "utf8"),
        );
        await client.query("INSERT INTO schema_migrations(name) VALUES($1)", [
          migration,
        ]);
        console.log(`Applied ${migration}`);
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  }
} catch (error) {
  throw error;
} finally {
  client.release();
  await pool.end();
}
