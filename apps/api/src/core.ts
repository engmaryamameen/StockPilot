import { config } from "dotenv";
import { fileURLToPath } from "node:url";
config({ path: fileURLToPath(new URL("../../../.env", import.meta.url)) });
import express, {
  type Request,
  type Response,
  type NextFunction,
} from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import pg, { type PoolClient } from "pg";
import { z } from "zod";

if (
  !process.env.DATABASE_URL ||
  !process.env.JWT_SECRET ||
  process.env.JWT_SECRET.length < 32
)
  throw new Error(
    "Set DATABASE_URL and a JWT_SECRET of at least 32 characters",
  );
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
export const app = express();
app.use(
  cors({
    origin: process.env.WEB_ORIGIN || "http://localhost:5173",
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser());
export type Actor = {
  id: string;
  shopId: string;
  role: "owner" | "staff";
  name: string;
  shopName: string;
  currency: "PKR" | "USD";
};
export type Req = Request & { actor?: Actor };
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export const asyncRoute =
  (fn: (req: Req, res: Response) => Promise<unknown>) =>
  (req: Req, res: Response, next: NextFunction) =>
    Promise.resolve(fn(req, res)).catch(next);
export const uuid = z.string().uuid();
export const money = z.number().int().min(0).max(1_000_000_000);
export const productInput = z.object({
  name: z.string().trim().min(1).max(120),
  sku: z.string().trim().min(1).max(80),
  category: z.string().trim().max(80).default(""),
  priceMinor: money,
  costMinor: money,
  reorderThreshold: z.number().int().min(0).max(1_000_000),
  barcode: z.string().trim().max(80).nullable().optional(),
});
export const stockInput = z.object({
  productId: uuid,
  kind: z.enum(["received", "sale", "return", "damaged", "correction"]),
  quantity: z.number().int().positive().max(1_000_000),
  direction: z.enum(["increase", "decrease"]).optional(),
  reason: z.string().trim().min(1).max(500),
});
export const orderInput = z.object({
  customerName: z.string().trim().max(120).default(""),
  items: z
    .array(
      z.object({
        productId: uuid,
        quantity: z.number().int().positive().max(1_000_000),
      }),
    )
    .min(1)
    .max(100),
});
export function actor(req: Req): Actor {
  if (!req.actor) throw new HttpError(401, "Sign in to continue");
  return req.actor;
}
export function owner(req: Req): Actor {
  const a = actor(req);
  if (a.role !== "owner")
    throw new HttpError(403, "Only the owner can change account settings");
  return a;
}
export function cookie(res: Response, userId: string, shopId: string) {
  res.cookie(
    "stockpilot",
    jwt.sign({ userId, shopId }, process.env.JWT_SECRET!, { expiresIn: "7d" }),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 86400000,
      path: "/",
    },
  );
}
async function session(req: Req, res: Response, next: NextFunction) {
  try {
    const token = req.cookies.stockpilot;
    if (!token) return next();
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
      userId: string;
      shopId: string;
    };
    const q = await pool.query(
      "SELECT u.id,u.name,m.shop_id,m.role,s.name AS shop_name,s.currency FROM shop_memberships m JOIN users u ON u.id=m.user_id JOIN shops s ON s.id=m.shop_id WHERE m.user_id=$1 AND m.shop_id=$2 AND m.active=true",
      [decoded.userId, decoded.shopId],
    );
    if (q.rowCount)
      req.actor = {
        id: q.rows[0].id,
        name: q.rows[0].name,
        shopId: q.rows[0].shop_id,
        role: q.rows[0].role,
        shopName: q.rows[0].shop_name,
        currency: q.rows[0].currency,
      };
    next();
  } catch {
    next();
  }
}
app.use("/api", session);
export const tx = async <T>(fn: (c: PoolClient) => Promise<T>): Promise<T> => {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const result = await fn(c);
    await c.query("COMMIT");
    return result;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
};
export const availability = async (
  c: PoolClient,
  shopId: string,
  productId: string,
) =>
  Number(
    (
      await c.query(
        "SELECT COALESCE(SUM(delta),0)::int AS quantity FROM inventory_movements WHERE shop_id=$1 AND product_id=$2",
        [shopId, productId],
      )
    ).rows[0].quantity,
  );
