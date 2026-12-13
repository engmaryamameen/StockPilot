import { config } from "dotenv";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
config({ path: fileURLToPath(new URL("../../../.env", import.meta.url)) });
import pg from "pg";
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const sql = await readFile(
  fileURLToPath(new URL("./schema.sql", import.meta.url)),
  "utf8",
);
try {
  await pool.query(sql);
  console.log("Database ready");
} finally {
  await pool.end();
}
