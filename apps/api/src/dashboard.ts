import { z } from "zod";
import { app, pool, actor, owner, asyncRoute, HttpError } from "./core.js";

app.get(
  "/api/dashboard",
  asyncRoute(async (req, res) => {
    const a = actor(req);
    const dates = z
      .object({
        from: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/)
          .optional(),
        to: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/)
          .optional(),
      })
      .parse(req.query);
    const from =
        dates.from ||
        new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10),
      to = dates.to || new Date().toISOString().slice(0, 10);
    if (from > to)
      throw new HttpError(400, "Start date must come before end date");
    const [low, orders, movements, summary] = await Promise.all([
      pool.query(
        "SELECT p.id,p.name,p.sku,p.reorder_threshold,COALESCE(SUM(m.delta),0)::int AS quantity FROM products p LEFT JOIN inventory_movements m ON m.product_id=p.id AND m.shop_id=p.shop_id WHERE p.shop_id=$1 AND p.archived_at IS NULL GROUP BY p.id HAVING COALESCE(SUM(m.delta),0)<=p.reorder_threshold ORDER BY quantity,p.name LIMIT 100",
        [a.shopId],
      ),
      pool.query(
        "SELECT id,reference,status,created_at FROM orders WHERE shop_id=$1 ORDER BY created_at DESC LIMIT 5",
        [a.shopId],
      ),
      pool.query(
        "SELECT m.id,m.kind,m.delta,m.reason,m.created_at,p.name AS product_name,u.name AS actor_name FROM inventory_movements m JOIN products p ON p.id=m.product_id JOIN users u ON u.id=m.actor_id WHERE m.shop_id=$1 ORDER BY m.created_at DESC,m.id DESC LIMIT 5",
        [a.shopId],
      ),
      pool.query(
        "SELECT (SELECT COALESCE(SUM(i.quantity*i.unit_price_minor),0)::bigint FROM orders o JOIN order_items i ON i.order_id=o.id AND i.shop_id=o.shop_id WHERE o.shop_id=$1 AND o.status='completed' AND o.completed_at >= $2::date AND o.completed_at < ($3::date + interval '1 day')) AS sales_minor,(SELECT COUNT(*)::int FROM orders WHERE shop_id=$1 AND status='completed' AND completed_at >= $2::date AND completed_at < ($3::date + interval '1 day')) AS completed_orders,(SELECT COALESCE(SUM(delta),0)::int FROM inventory_movements WHERE shop_id=$1 AND created_at >= $2::date AND created_at < ($3::date + interval '1 day')) AS stock_change",
        [a.shopId, from, to],
      ),
    ]);
    res.json({
      from,
      to,
      lowStock: low.rows,
      recentOrders: orders.rows,
      recentMovements: movements.rows,
      summary: summary.rows[0],
    });
  }),
);
function csv(rows: unknown[][]) {
  return (
    rows
      .map((row) =>
        row.map((v) => `"${String(v ?? "").replaceAll('"', '""')}"`).join(","),
      )
      .join("\r\n") + "\r\n"
  );
}
app.get(
  "/api/export/products.csv",
  asyncRoute(async (req, res) => {
    const a = owner(req);
    const q = await pool.query(
      "SELECT p.*,COALESCE(SUM(m.delta),0)::int AS quantity FROM products p LEFT JOIN inventory_movements m ON m.product_id=p.id AND m.shop_id=p.shop_id WHERE p.shop_id=$1 GROUP BY p.id ORDER BY p.name",
      [a.shopId],
    );
    res
      .type("text/csv")
      .attachment("products.csv")
      .send(
        csv([
          [
            "SKU",
            "Name",
            "Category",
            "Price minor",
            "Cost minor",
            "Quantity",
            "Reorder threshold",
            "Barcode",
            "Archived",
          ],
          ...q.rows.map((p) => [
            p.sku,
            p.name,
            p.category,
            p.price_minor,
            p.cost_minor,
            p.quantity,
            p.reorder_threshold,
            p.barcode,
            Boolean(p.archived_at),
          ]),
        ]),
      );
  }),
);
app.get(
  "/api/export/orders.csv",
  asyncRoute(async (req, res) => {
    const a = owner(req);
    const q = await pool.query(
      "SELECT o.reference,o.status,o.customer_name,o.created_at,o.completed_at,i.sku,i.product_name,i.quantity,i.unit_price_minor FROM orders o JOIN order_items i ON i.order_id=o.id AND i.shop_id=o.shop_id WHERE o.shop_id=$1 ORDER BY o.created_at DESC",
      [a.shopId],
    );
    res
      .type("text/csv")
      .attachment("orders.csv")
      .send(
        csv([
          [
            "Reference",
            "Status",
            "Customer",
            "Created",
            "Completed",
            "SKU",
            "Product",
            "Quantity",
            "Unit price minor",
          ],
          ...q.rows.map((o) => [
            o.reference,
            o.status,
            o.customer_name,
            o.created_at?.toISOString(),
            o.completed_at?.toISOString(),
            o.sku,
            o.product_name,
            o.quantity,
            o.unit_price_minor,
          ]),
        ]),
      );
  }),
);
