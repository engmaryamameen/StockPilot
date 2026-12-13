import { randomBytes } from "node:crypto";
import {
  app,
  actor,
  orderInput,
  tx,
  pool,
  uuid,
  asyncRoute,
  HttpError,
  availability,
} from "./core.js";

app.get(
  "/api/orders",
  asyncRoute(async (req, res) => {
    const a = actor(req);
    const q = await pool.query(
      "SELECT o.*,COALESCE(SUM(i.quantity*i.unit_price_minor),0)::int AS total_minor FROM orders o LEFT JOIN order_items i ON i.order_id=o.id AND i.shop_id=o.shop_id WHERE o.shop_id=$1 GROUP BY o.id ORDER BY o.created_at DESC LIMIT 200",
      [a.shopId],
    );
    res.json(q.rows);
  }),
);
app.get(
  "/api/orders/:id",
  asyncRoute(async (req, res) => {
    const a = actor(req),
      id = uuid.parse(req.params.id);
    const q = await pool.query(
      "SELECT * FROM orders WHERE id=$1 AND shop_id=$2",
      [id, a.shopId],
    );
    if (!q.rowCount) throw new HttpError(404, "Order not found");
    const items = await pool.query(
      "SELECT * FROM order_items WHERE order_id=$1 AND shop_id=$2 ORDER BY id",
      [id, a.shopId],
    );
    res.json({ ...q.rows[0], items: items.rows });
  }),
);
app.post(
  "/api/orders",
  asyncRoute(async (req, res) => {
    const a = actor(req),
      v = orderInput.parse(req.body);
    if (new Set(v.items.map((i) => i.productId)).size !== v.items.length)
      throw new HttpError(400, "Add each product only once");
    const result = await tx(async (c) => {
      const reference = `SP-${Date.now().toString(36).toUpperCase()}-${randomBytes(3).toString("hex").toUpperCase()}`;
      const q = await c.query(
        "INSERT INTO orders(shop_id,reference,customer_name,created_by) VALUES($1,$2,$3,$4) RETURNING *",
        [a.shopId, reference, v.customerName, a.id],
      );
      for (const item of v.items) {
        const p = await c.query(
          "SELECT * FROM products WHERE id=$1 AND shop_id=$2 AND archived_at IS NULL",
          [item.productId, a.shopId],
        );
        if (!p.rowCount) throw new HttpError(404, "Active product not found");
        await c.query(
          "INSERT INTO order_items(shop_id,order_id,product_id,product_name,sku,quantity,unit_price_minor) VALUES($1,$2,$3,$4,$5,$6,$7)",
          [
            a.shopId,
            q.rows[0].id,
            p.rows[0].id,
            p.rows[0].name,
            p.rows[0].sku,
            item.quantity,
            p.rows[0].price_minor,
          ],
        );
      }
      return q.rows[0];
    });
    res.status(201).json(result);
  }),
);
app.post(
  "/api/orders/:id/complete",
  asyncRoute(async (req, res) => {
    const a = actor(req),
      id = uuid.parse(req.params.id);
    const result = await tx(async (c) => {
      const oq = await c.query(
        "SELECT * FROM orders WHERE id=$1 AND shop_id=$2 FOR UPDATE",
        [id, a.shopId],
      );
      if (!oq.rowCount) throw new HttpError(404, "Order not found");
      const order = oq.rows[0];
      if (order.status === "completed") return order;
      if (order.status !== "draft")
        throw new HttpError(409, "Cancelled orders cannot be completed");
      const iq = await c.query(
        "SELECT * FROM order_items WHERE order_id=$1 AND shop_id=$2 ORDER BY product_id",
        [id, a.shopId],
      );
      for (const item of iq.rows) {
        await c.query(
          "SELECT id FROM products WHERE id=$1 AND shop_id=$2 FOR UPDATE",
          [item.product_id, a.shopId],
        );
        const current = await availability(c, a.shopId, item.product_id);
        if (current < item.quantity)
          throw new HttpError(
            409,
            `${item.product_name}: ${current} available, ${item.quantity} needed`,
          );
      }
      for (const item of iq.rows)
        await c.query(
          "INSERT INTO inventory_movements(shop_id,product_id,order_id,actor_id,kind,delta,reason) VALUES($1,$2,$3,$4,'sale',$5,$6)",
          [
            a.shopId,
            item.product_id,
            id,
            a.id,
            -item.quantity,
            `Order ${order.reference}`,
          ],
        );
      return (
        await c.query(
          "UPDATE orders SET status='completed',completed_at=now() WHERE id=$1 RETURNING *",
          [id],
        )
      ).rows[0];
    });
    res.json(result);
  }),
);
app.post(
  "/api/orders/:id/cancel",
  asyncRoute(async (req, res) => {
    const a = actor(req),
      id = uuid.parse(req.params.id);
    const result = await tx(async (c) => {
      const oq = await c.query(
        "SELECT * FROM orders WHERE id=$1 AND shop_id=$2 FOR UPDATE",
        [id, a.shopId],
      );
      if (!oq.rowCount) throw new HttpError(404, "Order not found");
      const order = oq.rows[0];
      if (order.status === "cancelled") return order;
      if (order.status === "completed") {
        const iq = await c.query(
          "SELECT * FROM order_items WHERE order_id=$1 AND shop_id=$2 ORDER BY product_id",
          [id, a.shopId],
        );
        for (const item of iq.rows) {
          await c.query(
            "SELECT id FROM products WHERE id=$1 AND shop_id=$2 FOR UPDATE",
            [item.product_id, a.shopId],
          );
          await c.query(
            "INSERT INTO inventory_movements(shop_id,product_id,order_id,actor_id,kind,delta,reason) VALUES($1,$2,$3,$4,'cancellation',$5,$6)",
            [
              a.shopId,
              item.product_id,
              id,
              a.id,
              item.quantity,
              `Cancelled order ${order.reference}`,
            ],
          );
        }
      }
      return (
        await c.query(
          "UPDATE orders SET status='cancelled',cancelled_at=now() WHERE id=$1 RETURNING *",
          [id],
        )
      ).rows[0];
    });
    res.json(result);
  }),
);
