import { Router } from "express";
import { z } from "zod";
import { asyncRoute } from "../../shared/http.js";
import { actor, owner } from "../../shared/session.js";
import { requirePermission } from "../../shared/permissions.js";
import { getDashboard } from "./service.js";
import { ordersCsv, productsCsv } from "./exports.js";

export const router = Router();
const dateRange = z.object({
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  timeZone: z
    .string()
    .max(80)
    .refine((value) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: value });
        return true;
      } catch {
        return false;
      }
    }, "Invalid time zone")
    .optional(),
});

router.get(
  "/api/dashboard",
  asyncRoute(async (request, response) => {
    const dates = dateRange.parse(request.query);
    const from =
      dates.from ||
      new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
    const to = dates.to || new Date().toISOString().slice(0, 10);
    response.json(
      await getDashboard(
        requirePermission(actor(request), "dashboard.view").shopId,
        from,
        to,
        dates.timeZone || "UTC",
      ),
    );
  }),
);
router.get(
  "/api/export/products.csv",
  asyncRoute(async (request, response) => {
    response
      .type("text/csv")
      .attachment("products.csv")
      .send(await productsCsv(owner(request).shopId));
  }),
);
router.get(
  "/api/export/orders.csv",
  asyncRoute(async (request, response) => {
    response
      .type("text/csv")
      .attachment("orders.csv")
      .send(await ordersCsv(owner(request).shopId));
  }),
);
