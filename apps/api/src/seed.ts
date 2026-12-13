import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import pg from "pg";

config({ path: fileURLToPath(new URL("../../../.env", import.meta.url)) });
if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL");
if (process.env.NODE_ENV === "production")
  throw new Error("Demo seed is for development only");
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();
try {
  await client.query("BEGIN");
  const existing = await client.query(
    "SELECT id FROM users WHERE email='demo@stockpilot.local'",
  );
  if (existing.rowCount) {
    console.log("Demo shop already exists");
    await client.query("ROLLBACK");
  } else {
    const shop = await client.query(
      "INSERT INTO shops(name,currency) VALUES('Demo Corner Shop','PKR') RETURNING id",
    );
    const hash = await bcrypt.hash("demo-password-123", 12);
    const user = await client.query(
      "INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id",
      ["Demo Owner", "demo@stockpilot.local", hash],
    );
    await client.query(
      "INSERT INTO shop_memberships(shop_id,user_id,role) VALUES($1,$2,'owner')",
      [shop.rows[0].id, user.rows[0].id],
    );
    for (const p of [
      {
        name: "USB-C Cable",
        sku: "DEMO-CBL-001",
        category: "Accessories",
        price: 149900,
        cost: 80000,
        threshold: 5,
        quantity: 18,
      },
      {
        name: "Notebook A5",
        sku: "DEMO-NBK-002",
        category: "Stationery",
        price: 45000,
        cost: 25000,
        threshold: 8,
        quantity: 4,
      },
      {
        name: "Water Bottle",
        sku: "DEMO-WTR-003",
        category: "Home",
        price: 89900,
        cost: 50000,
        threshold: 3,
        quantity: 12,
      },
    ]) {
      const product = await client.query(
        "INSERT INTO products(shop_id,name,sku,category,price_minor,cost_minor,reorder_threshold) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id",
        [
          shop.rows[0].id,
          p.name,
          p.sku,
          p.category,
          p.price,
          p.cost,
          p.threshold,
        ],
      );
      await client.query(
        "INSERT INTO inventory_movements(shop_id,product_id,actor_id,kind,delta,reason) VALUES($1,$2,$3,'received',$4,'Demo supplier delivery')",
        [shop.rows[0].id, product.rows[0].id, user.rows[0].id, p.quantity],
      );
    }
    await client.query("COMMIT");
    console.log("Demo shop created: demo@stockpilot.local / demo-password-123");
  }
} catch (e) {
  await client.query("ROLLBACK");
  throw e;
} finally {
  client.release();
  await pool.end();
}
