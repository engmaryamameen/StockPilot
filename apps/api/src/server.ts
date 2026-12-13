import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { app, HttpError } from "./core.js";
import "./auth.js";
import "./products.js";
import "./stock.js";
import "./orders.js";
import "./dashboard.js";
import "./team.js";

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
  if ((err as { code?: string })?.code === "23505")
    return res
      .status(409)
      .json({ error: "That SKU or email is already in use" });
  console.error(err);
  res.status(500).json({ error: "Something went wrong. Please try again." });
});
app.listen(Number(process.env.PORT) || 4000, () =>
  console.log(`StockPilot API on ${process.env.PORT || 4000}`),
);
