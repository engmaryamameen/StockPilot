import bcrypt from "bcryptjs";
import type { z } from "zod";
import { pool, transaction } from "../../shared/db.js";
import { HttpError } from "../../shared/http.js";
import { loginInput, registerInput } from "./schema.js";

type RegisterInput = z.infer<typeof registerInput>;
type LoginInput = z.infer<typeof loginInput>;
type Membership = {
  id: string;
  password_hash: string;
  shop_id: string;
  auth_version: number;
};

export async function registerOwner(input: RegisterInput) {
  const hash = await bcrypt.hash(input.password, 12);
  return transaction(async (client) => {
    const shop = await client.query<{ id: string }>(
      "INSERT INTO shops(name,currency) VALUES($1,$2) RETURNING id",
      [input.shopName, input.currency],
    );
    const user = await client.query<{ id: string }>(
      "INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id",
      [input.name, input.email, hash],
    );
    await client.query(
      "INSERT INTO shop_memberships(shop_id,user_id,role) VALUES($1,$2,'owner')",
      [shop.rows[0].id, user.rows[0].id],
    );
    return { shopId: shop.rows[0].id, userId: user.rows[0].id };
  });
}

export async function login(input: LoginInput) {
  const result = await pool.query<Membership>(
    "SELECT u.id,u.password_hash,u.auth_version,m.shop_id FROM users u JOIN shop_memberships m ON m.user_id=u.id WHERE lower(u.email)=lower($1) AND m.active=true AND u.deactivated_at IS NULL ORDER BY m.role DESC",
    [input.email],
  );
  if (
    !result.rowCount ||
    !(await bcrypt.compare(input.password, result.rows[0].password_hash))
  ) {
    throw new HttpError(401, "Email or password is incorrect");
  }
  const membership = result.rows.find(
    (row) => !input.shopId || row.shop_id === input.shopId,
  );
  if (!membership)
    throw new HttpError(403, "You do not have access to that shop");
  return {
    userId: membership.id,
    shopId: membership.shop_id,
    authVersion: membership.auth_version,
  };
}
