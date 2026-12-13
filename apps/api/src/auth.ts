import bcrypt from "bcryptjs";
import { z } from "zod";
import {
  app,
  pool,
  tx,
  cookie,
  asyncRoute,
  HttpError,
  actor,
  uuid,
} from "./core.js";

app.post(
  "/api/auth/register",
  asyncRoute(async (req, res) => {
    const input = z
      .object({
        shopName: z.string().trim().min(1).max(120),
        name: z.string().trim().min(1).max(120),
        email: z
          .string()
          .email()
          .transform((v) => v.toLowerCase()),
        password: z.string().min(8).max(200),
        currency: z.enum(["PKR", "USD"]),
      })
      .parse(req.body);
    const hash = await bcrypt.hash(input.password, 12);
    const result = await tx(async (c) => {
      const shop = await c.query(
        "INSERT INTO shops(name,currency) VALUES($1,$2) RETURNING id",
        [input.shopName, input.currency],
      );
      const user = await c.query(
        "INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id",
        [input.name, input.email, hash],
      );
      await c.query(
        "INSERT INTO shop_memberships(shop_id,user_id,role) VALUES($1,$2,'owner')",
        [shop.rows[0].id, user.rows[0].id],
      );
      return { shopId: shop.rows[0].id, userId: user.rows[0].id };
    });
    cookie(res, result.userId, result.shopId);
    res.status(201).json({ ok: true });
  }),
);
app.post(
  "/api/auth/login",
  asyncRoute(async (req, res) => {
    const input = z
      .object({
        email: z.string().email(),
        password: z.string(),
        shopId: uuid.optional(),
      })
      .parse(req.body);
    const q = await pool.query(
      "SELECT u.id,u.password_hash,m.shop_id FROM users u JOIN shop_memberships m ON m.user_id=u.id WHERE lower(u.email)=lower($1) AND m.active=true ORDER BY m.role DESC",
      [input.email],
    );
    if (
      !q.rowCount ||
      !(await bcrypt.compare(input.password, q.rows[0].password_hash))
    )
      throw new HttpError(401, "Email or password is incorrect");
    const membership = q.rows.find(
      (x) => !input.shopId || x.shop_id === input.shopId,
    );
    if (!membership)
      throw new HttpError(403, "You do not have access to that shop");
    cookie(res, membership.id, membership.shop_id);
    res.json({ ok: true });
  }),
);
app.post("/api/auth/logout", (_req, res) => {
  res.clearCookie("stockpilot", { path: "/" });
  res.json({ ok: true });
});
app.get(
  "/api/me",
  asyncRoute(async (req, res) => res.json(actor(req))),
);
