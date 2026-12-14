import express, {
  type Request,
  type Response,
  type NextFunction,
} from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { ZodError } from "zod";
import { env } from "./shared/config.js";
import { HttpError } from "./shared/http.js";
import { loadSession } from "./shared/session.js";
import { router as auth } from "./features/auth/routes.js";
import { router as products } from "./features/products/routes.js";
import { router as inventory } from "./features/inventory/routes.js";
import { router as orders } from "./features/orders/routes.js";
import { router as dashboard } from "./features/dashboard/routes.js";
import { router as team } from "./features/team/routes.js";
import { router as profile } from "./features/profile/routes.js";
import { router as shop } from "./features/shop/routes.js";

export const app = express();
app.use(cors({ origin: env.webOrigin, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use("/api", loadSession);
app.use(auth, products, inventory, orders, dashboard, team, profile, shop);

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ZodError)
    return res.status(400).json({
      error: err.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; "),
    });
  if (err instanceof HttpError)
    return res.status(err.status).json({ error: err.message });
  if ((err as { type?: string })?.type === "entity.too.large")
    return res.status(413).json({ error: "Image must be under 2 MB" });
  if ((err as { code?: string })?.code === "23505")
    return res
      .status(409)
      .json({ error: "That SKU or email is already in use" });
  console.error(err);
  res.status(500).json({ error: "Something went wrong. Please try again." });
});
