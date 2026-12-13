import type { PoolClient } from "pg";
import type { z } from "zod";
import { pool, transaction } from "../../shared/db.js";
import { HttpError } from "../../shared/http.js";
import type { Actor } from "../../shared/session.js";
import { stockInput } from "./schema.js";

type StockInput = z.infer<typeof stockInput>;
type MovementKind = StockInput["kind"] | "cancellation";

export async function recentStockMovements(shopId: string) {
  const result = await pool.query(
    `SELECT m.id,m.kind,m.delta,m.reason,m.created_at,p.name AS product_name,u.name AS actor_name
     FROM inventory_movements m JOIN products p ON p.id=m.product_id JOIN users u ON u.id=m.actor_id
     WHERE m.shop_id=$1 ORDER BY m.created_at DESC,m.id DESC LIMIT 20`,
    [shopId],
  );
  return result.rows;
}

export async function availability(
  client: PoolClient,
  shopId: string,
  productId: string,
): Promise<number> {
  const result = await client.query<{ quantity: number }>(
    "SELECT COALESCE(SUM(delta),0)::int AS quantity FROM inventory_movements WHERE shop_id=$1 AND product_id=$2",
    [shopId, productId],
  );
  return result.rows[0].quantity;
}

export async function insertMovement(
  client: PoolClient,
  input: {
    shopId: string;
    productId: string;
    orderId?: string;
    actorId: string;
    kind: MovementKind;
    delta: number;
    reason: string;
  },
) {
  const result = await client.query(
    "INSERT INTO inventory_movements(shop_id,product_id,order_id,actor_id,kind,delta,reason) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *",
    [
      input.shopId,
      input.productId,
      input.orderId ?? null,
      input.actorId,
      input.kind,
      input.delta,
      input.reason,
    ],
  );
  return result.rows[0];
}

function stockDelta(input: StockInput): number {
  if (input.kind === "correction")
    return input.direction === "decrease" ? -input.quantity : input.quantity;
  return input.kind === "sale" || input.kind === "damaged"
    ? -input.quantity
    : input.quantity;
}

export async function recordStock(actor: Actor, input: StockInput) {
  return transaction(async (client) => {
    const product = await client.query(
      "SELECT id FROM products WHERE id=$1 AND shop_id=$2 AND archived_at IS NULL FOR UPDATE",
      [input.productId, actor.shopId],
    );
    if (!product.rowCount) throw new HttpError(404, "Active product not found");

    const current = await availability(client, actor.shopId, input.productId);
    const delta = stockDelta(input);
    if (current + delta < 0)
      throw new HttpError(409, `Only ${current} items available`);

    const movement = await insertMovement(client, {
      shopId: actor.shopId,
      productId: input.productId,
      actorId: actor.id,
      kind: input.kind,
      delta,
      reason: input.reason,
    });
    return { ...movement, quantity: current + delta };
  });
}
