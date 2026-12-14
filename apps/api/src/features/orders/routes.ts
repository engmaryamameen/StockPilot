import { Router } from "express";
import { asyncRoute, uuid } from "../../shared/http.js";
import { actor } from "../../shared/session.js";
import { requirePermission } from "../../shared/permissions.js";
import { orderInput } from "./schema.js";
import { pageQuery } from "../../shared/pagination.js";
import { z } from "zod";
import {
  cancelOrder,
  completeOrder,
  createOrder,
  getOrder,
  listOrders,
} from "./service.js";

export const router = Router();
const orderSort = z.object({
  sortBy: z
    .enum(["created", "reference", "customer", "date", "total", "status"])
    .default("date"),
  sortDirection: z.enum(["asc", "desc"]).default("desc"),
});

router.get(
  "/api/orders",
  asyncRoute(async (request, response) => {
    response.json(
      await listOrders(
        requirePermission(actor(request), "orders.view").shopId,
        pageQuery.parse(request.query),
        String(request.query.search || "").slice(0, 100),
        orderSort.parse(request.query),
      ),
    );
  }),
);
router.get(
  "/api/orders/:id",
  asyncRoute(async (request, response) => {
    response.json(
      await getOrder(
        requirePermission(actor(request), "orders.view").shopId,
        uuid.parse(request.params.id),
      ),
    );
  }),
);
router.post(
  "/api/orders",
  asyncRoute(async (request, response) => {
    response
      .status(201)
      .json(
        await createOrder(
          requirePermission(actor(request), "orders.manage"),
          orderInput.parse(request.body),
        ),
      );
  }),
);
router.post(
  "/api/orders/:id/complete",
  asyncRoute(async (request, response) => {
    response.json(
      await completeOrder(
        requirePermission(actor(request), "orders.manage"),
        uuid.parse(request.params.id),
      ),
    );
  }),
);
router.post(
  "/api/orders/:id/cancel",
  asyncRoute(async (request, response) => {
    response.json(
      await cancelOrder(
        requirePermission(actor(request), "orders.manage"),
        uuid.parse(request.params.id),
      ),
    );
  }),
);
