import { Router } from "express";
import { asyncRoute } from "../../shared/http.js";
import { actor } from "../../shared/session.js";
import { requirePermission } from "../../shared/permissions.js";
import { recentStockMovements } from "./service.js";
import { stockInput } from "./schema.js";
import { recordStock } from "./service.js";

export const router = Router();

router.get(
  "/api/stock/history",
  asyncRoute(async (request, response) => {
    response.json(
      await recentStockMovements(
        requirePermission(actor(request), "stock.view").shopId,
      ),
    );
  }),
);

router.post(
  "/api/stock",
  asyncRoute(async (request, response) => {
    const result = await recordStock(
      requirePermission(actor(request), "stock.manage"),
      stockInput.parse(request.body),
    );
    response.status(201).json(result);
  }),
);
