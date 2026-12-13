import type { NextFunction, Response } from "express";
import jwt from "jsonwebtoken";
import { pool } from "./db.js";
import { env } from "./config.js";
import { HttpError, type AuthenticatedRequest } from "./http.js";
import type { Permission } from "./permissions.js";

export type Actor = {
  id: string;
  authVersion: number;
  avatarVersion: number | null;
  shopId: string;
  role: "owner" | "staff";
  name: string;
  shopName: string;
  currency: string;
  permissions: Permission[];
};

export function actor(request: AuthenticatedRequest): Actor {
  if (!request.actor) throw new HttpError(401, "Sign in to continue");
  return request.actor;
}

export function owner(request: AuthenticatedRequest): Actor {
  const current = actor(request);
  if (current.role !== "owner")
    throw new HttpError(403, "Only the owner can change account settings");
  return current;
}

export function setSessionCookie(
  response: Response,
  userId: string,
  shopId: string,
  authVersion = 0,
) {
  response.cookie(
    "stockpilot",
    jwt.sign({ userId, shopId, authVersion }, env.jwtSecret, {
      expiresIn: "7d",
    }),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: env.production,
      maxAge: 7 * 86400000,
      path: "/",
    },
  );
}

export async function loadSession(
  request: AuthenticatedRequest,
  _response: Response,
  next: NextFunction,
) {
  const token = request.cookies.stockpilot;
  if (!token) return next();
  let decoded: { userId: string; shopId: string; authVersion?: number };
  try {
    decoded = jwt.verify(token, env.jwtSecret) as {
      userId: string;
      shopId: string;
      authVersion?: number;
    };
  } catch {
    return next();
  }
  try {
    const result = await pool.query(
      "SELECT u.id,u.name,u.auth_version,u.avatar_updated_at,u.avatar_bytes IS NOT NULL AS has_avatar,m.shop_id,m.role,m.permissions,s.name AS shop_name,s.currency FROM shop_memberships m JOIN users u ON u.id=m.user_id JOIN shops s ON s.id=m.shop_id WHERE m.user_id=$1 AND m.shop_id=$2 AND m.active=true AND u.deactivated_at IS NULL AND u.auth_version=$3",
      [decoded.userId, decoded.shopId, decoded.authVersion ?? 0],
    );
    if (result.rowCount) {
      const row = result.rows[0];
      request.actor = {
        id: row.id,
        authVersion: row.auth_version,
        avatarVersion: row.has_avatar
          ? (row.avatar_updated_at?.getTime() ?? null)
          : null,
        name: row.name,
        shopId: row.shop_id,
        role: row.role,
        shopName: row.shop_name,
        currency: row.currency,
        permissions: row.permissions,
      };
    }
    next();
  } catch (error) {
    next(error);
  }
}
