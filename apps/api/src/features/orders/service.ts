import { randomBytes } from "node:crypto";
import type { PoolClient } from "pg";
import type { z } from "zod";
import { pool, transaction } from "../../shared/db.js";
import { HttpError } from "../../shared/http.js";
import type { Actor } from "../../shared/session.js";
import { availability, insertMovement } from "../inventory/service.js";
import { orderInput } from "./schema.js";
import { pageResult, type PageQuery } from "../../shared/pagination.js";

type OrderInput = z.infer<typeof orderInput>;
type OrderSort = {
  sortBy: "created" | "reference" | "customer" | "date" | "total" | "status";
  sortDirection: "asc" | "desc";
};
const orderSortExpressions: Record<OrderSort["sortBy"], string> = {
  created: "o.created_at",
  reference: "LOWER(o.reference)",
  customer: "LOWER(COALESCE(o.customer_name,'Walk-in'))",
  date: "o.created_at",
  total: "COALESCE(SUM(i.quantity*i.unit_price_minor),0)",
  status: "o.status",
};
type OrderRow = {
  id: string;
  reference: string;
  status: "draft" | "completed" | "cancelled";
};
type ProductRow = {
  id: string;
  name: string;
  sku: string;
  price_minor: number;
};
type ItemRow = { product_id: string; product_name: string; quantity: number };

export async function listOrders(
  shopId: string,
  page: PageQuery,
  search = "",
  sort: OrderSort = { sortBy: "date", sortDirection: "desc" },
) {
  const filter =
    "o.shop_id=$1 AND (o.reference ILIKE $2 OR o.customer_name ILIKE $2)";
  const params = [shopId, `%${search}%`];
  const [count, result] = await Promise.all([
    pool.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM orders o WHERE ${filter}`,
      params,
    ),
    pool.query(
      `SELECT o.*,COALESCE(SUM(i.quantity*i.unit_price_minor),0)::int AS total_minor
       FROM orders o LEFT JOIN order_items i ON i.order_id=o.id AND i.shop_id=o.shop_id
       WHERE ${filter} GROUP BY o.id ORDER BY ${orderSortExpressions[sort.sortBy]} ${sort.sortDirection === "asc" ? "ASC" : "DESC"},o.id ${sort.sortDirection === "asc" ? "ASC" : "DESC"} LIMIT $3 OFFSET $4`,
      [...params, page.pageSize, (page.page - 1) * page.pageSize],
    ),
  ]);
  return pageResult(result.rows, count.rows[0].total, page);
}

export async function getOrder(shopId: string, id: string) {
  const order = await pool.query<OrderRow>(
    "SELECT * FROM orders WHERE id=$1 AND shop_id=$2",
    [id, shopId],
  );
  if (!order.rowCount) throw new HttpError(404, "Order not found");
  const items = await pool.query(
    "SELECT * FROM order_items WHERE order_id=$1 AND shop_id=$2 ORDER BY id",
    [id, shopId],
  );
  return { ...order.rows[0], items: items.rows };
}

export async function createOrder(actor: Actor, input: OrderInput) {
  if (
    new Set(input.items.map((item) => item.productId)).size !==
    input.items.length
  ) {
    throw new HttpError(400, "Add each product only once");
  }
  return transaction(async (client) => {
    const products = new Map<string, ProductRow>();
    // Match the lock order used at completion so concurrent stock changes cannot
    // slip between checking a product and saving the draft.
    for (const item of [...input.items].sort((a, b) =>
      a.productId.localeCompare(b.productId),
    )) {
      const product = await client.query<ProductRow>(
        "SELECT id,name,sku,price_minor FROM products WHERE id=$1 AND shop_id=$2 AND archived_at IS NULL FOR UPDATE",
        [item.productId, actor.shopId],
      );
      if (!product.rowCount)
        throw new HttpError(404, "Active product not found");
      const snapshot = product.rows[0];
      const current = await availability(client, actor.shopId, snapshot.id);
      if (current < item.quantity) {
        throw new HttpError(
          409,
          `${snapshot.name}: ${current} available, ${item.quantity} needed`,
        );
      }
      products.set(snapshot.id, snapshot);
    }

    const reference = `SP-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString("hex").toUpperCase()}`;
    const order = await client.query<OrderRow>(
      "INSERT INTO orders(shop_id,reference,customer_name,created_by) VALUES($1,$2,$3,$4) RETURNING *",
      [actor.shopId, reference, input.customerName, actor.id],
    );
    for (const item of input.items) {
      const snapshot = products.get(item.productId)!;
      await client.query(
        "INSERT INTO order_items(shop_id,order_id,product_id,product_name,sku,quantity,unit_price_minor) VALUES($1,$2,$3,$4,$5,$6,$7)",
        [
          actor.shopId,
          order.rows[0].id,
          snapshot.id,
          snapshot.name,
          snapshot.sku,
          item.quantity,
          snapshot.price_minor,
        ],
      );
    }
    return order.rows[0];
  });
}

async function lockedOrder(
  client: PoolClient,
  shopId: string,
  id: string,
): Promise<OrderRow> {
  const result = await client.query<OrderRow>(
    "SELECT * FROM orders WHERE id=$1 AND shop_id=$2 FOR UPDATE",
    [id, shopId],
  );
  if (!result.rowCount) throw new HttpError(404, "Order not found");
  return result.rows[0];
}

async function orderItems(
  client: PoolClient,
  shopId: string,
  orderId: string,
): Promise<ItemRow[]> {
  const result = await client.query<ItemRow>(
    "SELECT product_id,product_name,quantity FROM order_items WHERE order_id=$1 AND shop_id=$2 ORDER BY product_id",
    [orderId, shopId],
  );
  return result.rows;
}

export async function completeOrder(actor: Actor, id: string) {
  return transaction(async (client) => {
    const order = await lockedOrder(client, actor.shopId, id);
    if (order.status === "completed") return order;
    if (order.status !== "draft")
      throw new HttpError(409, "Cancelled orders cannot be completed");

    const items = await orderItems(client, actor.shopId, id);
    // Consistent product lock order prevents deadlocks between simultaneous orders.
    for (const item of items) {
      await client.query(
        "SELECT id FROM products WHERE id=$1 AND shop_id=$2 FOR UPDATE",
        [item.product_id, actor.shopId],
      );
      const current = await availability(client, actor.shopId, item.product_id);
      if (current < item.quantity) {
        throw new HttpError(
          409,
          `${item.product_name}: ${current} available, ${item.quantity} needed`,
        );
      }
    }
    for (const item of items) {
      await insertMovement(client, {
        shopId: actor.shopId,
        productId: item.product_id,
        orderId: id,
        actorId: actor.id,
        kind: "sale",
        delta: -item.quantity,
        reason: `Order ${order.reference}`,
      });
    }
    const result = await client.query<OrderRow>(
      "UPDATE orders SET status='completed',completed_at=now() WHERE id=$1 AND shop_id=$2 RETURNING *",
      [id, actor.shopId],
    );
    return result.rows[0];
  });
}

export async function cancelOrder(actor: Actor, id: string) {
  return transaction(async (client) => {
    const order = await lockedOrder(client, actor.shopId, id);
    if (order.status === "cancelled") return order;
    if (order.status === "completed") {
      const items = await orderItems(client, actor.shopId, id);
      for (const item of items) {
        await client.query(
          "SELECT id FROM products WHERE id=$1 AND shop_id=$2 FOR UPDATE",
          [item.product_id, actor.shopId],
        );
        await insertMovement(client, {
          shopId: actor.shopId,
          productId: item.product_id,
          orderId: id,
          actorId: actor.id,
          kind: "cancellation",
          delta: item.quantity,
          reason: `Cancelled order ${order.reference}`,
        });
      }
    }
    const result = await client.query<OrderRow>(
      "UPDATE orders SET status='cancelled',cancelled_at=now() WHERE id=$1 AND shop_id=$2 RETURNING *",
      [id, actor.shopId],
    );
    return result.rows[0];
  });
}
