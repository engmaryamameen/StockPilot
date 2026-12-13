import { Router } from "express";
import { asyncRoute, uuid } from "../../shared/http.js";
import { actor } from "../../shared/session.js";
import { orderInput } from "./schema.js";
import { pageQuery } from "../../shared/pagination.js";
import {
  cancelOrder,
  completeOrder,
  createOrder,
  getOrder,
  listOrders,
} from "./service.js";

export const router = Router();

router.get(
  "/api/orders",
  asyncRoute(async (request, response) => {
    response.json(
      await listOrders(
        actor(request).shopId,
        pageQuery.parse(request.query),
        String(request.query.search || "").slice(0, 100),
      ),
    );
  }),
);
router.get(
  "/api/orders/:id",
  asyncRoute(async (request, response) => {
    response.json(
      await getOrder(actor(request).shopId, uuid.parse(request.params.id)),
    );
  }),
);
router.post(
  "/api/orders",
  asyncRoute(async (request, response) => {
    response
      .status(201)
      .json(await createOrder(actor(request), orderInput.parse(request.body)));
  }),
);
router.post(
  "/api/orders/:id/complete",
  asyncRoute(async (request, response) => {
    response.json(
      await completeOrder(actor(request), uuid.parse(request.params.id)),
    );
  }),
);
router.post(
  "/api/orders/:id/cancel",
  asyncRoute(async (request, response) => {
    response.json(
      await cancelOrder(actor(request), uuid.parse(request.params.id)),
    );
  }),
);
