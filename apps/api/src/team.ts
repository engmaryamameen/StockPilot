import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import {
  app,
  pool,
  owner,
  tx,
  cookie,
  uuid,
  asyncRoute,
  HttpError,
} from "./core.js";

app.get(
  "/api/staff",
  asyncRoute(async (req, res) => {
    const a = owner(req);
    const q = await pool.query(
      "SELECT u.id,u.name,u.email,m.role,m.active FROM shop_memberships m JOIN users u ON u.id=m.user_id WHERE m.shop_id=$1 ORDER BY m.role,u.name",
      [a.shopId],
    );
    res.json(q.rows);
  }),
);
app.post(
  "/api/invitations",
  asyncRoute(async (req, res) => {
    const a = owner(req),
      email = z.string().email().parse(req.body.email).toLowerCase();
    const token = randomBytes(32).toString("hex");
    await pool.query(
      "INSERT INTO invitations(shop_id,email,token_hash,expires_at,created_by) VALUES($1,$2,$3,now()+interval '7 days',$4)",
      [a.shopId, email, createHash("sha256").update(token).digest("hex"), a.id],
    );
    res.status(201).json({
      inviteUrl: `${process.env.WEB_ORIGIN || "http://localhost:5173"}/?invite=${token}`,
    });
  }),
);
app.post(
  "/api/invitations/accept",
  asyncRoute(async (req, res) => {
    const v = z
      .object({
        token: z.string().length(64),
        name: z.string().trim().min(1),
        password: z.string().min(8),
      })
      .parse(req.body);
    const result = await tx(async (c) => {
      const q = await c.query(
        "SELECT * FROM invitations WHERE token_hash=$1 AND accepted_at IS NULL AND expires_at>now() FOR UPDATE",
        [createHash("sha256").update(v.token).digest("hex")],
      );
      if (!q.rowCount) throw new HttpError(404, "Invite is invalid or expired");
      const invite = q.rows[0];
      const hash = await bcrypt.hash(v.password, 12);
      let u = await c.query("SELECT id FROM users WHERE email=$1", [
        invite.email,
      ]);
      if (u.rowCount)
        throw new HttpError(
          409,
          "This email already has an account; ask the owner for help",
        );
      u = await c.query(
        "INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id",
        [v.name, invite.email, hash],
      );
      await c.query(
        "INSERT INTO shop_memberships(shop_id,user_id,role) VALUES($1,$2,'staff')",
        [invite.shop_id, u.rows[0].id],
      );
      await c.query("UPDATE invitations SET accepted_at=now() WHERE id=$1", [
        invite.id,
      ]);
      return { userId: u.rows[0].id, shopId: invite.shop_id };
    });
    cookie(res, result.userId, result.shopId);
    res.status(201).json({ ok: true });
  }),
);
app.patch(
  "/api/staff/:id",
  asyncRoute(async (req, res) => {
    const a = owner(req),
      id = uuid.parse(req.params.id),
      active = z.boolean().parse(req.body.active);
    if (id === a.id && !active)
      throw new HttpError(400, "You cannot deactivate yourself");
    const q = await pool.query(
      "UPDATE shop_memberships SET active=$3 WHERE shop_id=$1 AND user_id=$2 AND role='staff' RETURNING user_id,active",
      [a.shopId, id, active],
    );
    if (!q.rowCount) throw new HttpError(404, "Staff account not found");
    res.json(q.rows[0]);
  }),
);
