import {
  app,
  actor,
  stockInput,
  tx,
  availability,
  asyncRoute,
  HttpError,
} from "./core.js";

app.post(
  "/api/stock",
  asyncRoute(async (req, res) => {
    const a = actor(req),
      v = stockInput.parse(req.body);
    const delta =
      v.kind === "correction"
        ? v.direction === "decrease"
          ? -v.quantity
          : v.quantity
        : ["sale", "damaged"].includes(v.kind)
          ? -v.quantity
          : v.quantity;
    const result = await tx(async (c) => {
      const p = await c.query(
        "SELECT id FROM products WHERE id=$1 AND shop_id=$2 AND archived_at IS NULL FOR UPDATE",
        [v.productId, a.shopId],
      );
      if (!p.rowCount) throw new HttpError(404, "Active product not found");
      const current = await availability(c, a.shopId, v.productId);
      if (current + delta < 0)
        throw new HttpError(409, `Only ${current} items available`);
      const q = await c.query(
        "INSERT INTO inventory_movements(shop_id,product_id,actor_id,kind,delta,reason) VALUES($1,$2,$3,$4,$5,$6) RETURNING *",
        [a.shopId, v.productId, a.id, v.kind, delta, v.reason],
      );
      return { ...q.rows[0], quantity: current + delta };
    });
    res.status(201).json(result);
  }),
);
