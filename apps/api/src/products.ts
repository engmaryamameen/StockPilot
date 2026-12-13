import {
  app,
  pool,
  actor,
  productInput,
  uuid,
  asyncRoute,
  HttpError,
} from "./core.js";

app.get(
  "/api/products",
  asyncRoute(async (req, res) => {
    const a = actor(req);
    const search = String(req.query.search || "").slice(0, 100);
    const archived = req.query.archived === "true";
    const q = await pool.query(
      `SELECT p.*,COALESCE(SUM(m.delta),0)::int AS quantity FROM products p LEFT JOIN inventory_movements m ON m.product_id=p.id AND m.shop_id=p.shop_id WHERE p.shop_id=$1 AND ($2::boolean OR p.archived_at IS NULL) AND (p.name ILIKE $3 OR p.sku ILIKE $3 OR p.category ILIKE $3) GROUP BY p.id ORDER BY p.name LIMIT 500`,
      [a.shopId, archived, `%${search}%`],
    );
    res.json(q.rows);
  }),
);
app.post(
  "/api/products",
  asyncRoute(async (req, res) => {
    const a = actor(req),
      p = productInput.parse(req.body);
    const q = await pool.query(
      "INSERT INTO products(shop_id,name,sku,category,price_minor,cost_minor,reorder_threshold,barcode) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *",
      [
        a.shopId,
        p.name,
        p.sku,
        p.category,
        p.priceMinor,
        p.costMinor,
        p.reorderThreshold,
        p.barcode || null,
      ],
    );
    res.status(201).json(q.rows[0]);
  }),
);
app.patch(
  "/api/products/:id",
  asyncRoute(async (req, res) => {
    const a = actor(req),
      id = uuid.parse(req.params.id),
      p = productInput.parse(req.body);
    const q = await pool.query(
      "UPDATE products SET name=$3,sku=$4,category=$5,price_minor=$6,cost_minor=$7,reorder_threshold=$8,barcode=$9 WHERE id=$1 AND shop_id=$2 AND archived_at IS NULL RETURNING *",
      [
        id,
        a.shopId,
        p.name,
        p.sku,
        p.category,
        p.priceMinor,
        p.costMinor,
        p.reorderThreshold,
        p.barcode || null,
      ],
    );
    if (!q.rowCount) throw new HttpError(404, "Product not found");
    res.json(q.rows[0]);
  }),
);
app.post(
  "/api/products/:id/archive",
  asyncRoute(async (req, res) => {
    const a = actor(req),
      id = uuid.parse(req.params.id);
    const q = await pool.query(
      "UPDATE products SET archived_at=COALESCE(archived_at,now()) WHERE id=$1 AND shop_id=$2 RETURNING id",
      [id, a.shopId],
    );
    if (!q.rowCount) throw new HttpError(404, "Product not found");
    res.json({ ok: true });
  }),
);
app.get(
  "/api/products/:id/history",
  asyncRoute(async (req, res) => {
    const a = actor(req),
      id = uuid.parse(req.params.id);
    const q = await pool.query(
      "SELECT m.*,u.name AS actor_name,o.reference AS order_reference FROM inventory_movements m JOIN users u ON u.id=m.actor_id LEFT JOIN orders o ON o.id=m.order_id AND o.shop_id=m.shop_id WHERE m.shop_id=$1 AND m.product_id=$2 ORDER BY m.created_at DESC,m.id DESC LIMIT 200",
      [a.shopId, id],
    );
    res.json(q.rows);
  }),
);
