import { Router } from "express";
import { asyncRoute, uuid } from "../../shared/http.js";
import { actor } from "../../shared/session.js";
import { requirePermission } from "../../shared/permissions.js";
import { createProductInput, productInput } from "./schema.js";
import { pageQuery } from "../../shared/pagination.js";
import {
  archiveProduct,
  createProduct,
  listProducts,
  productHistory,
  updateProduct,
} from "./service.js";

export const router = Router();

router.get(
  "/api/products",
  asyncRoute(async (request, response) => {
    const shopId = requirePermission(actor(request), "products.view").shopId;
    const search = String(request.query.search || "").slice(0, 100);
    response.json(
      await listProducts(
        shopId,
        search,
        request.query.archived === "true",
        pageQuery.parse(request.query),
      ),
    );
  }),
);
router.post(
  "/api/products",
  asyncRoute(async (request, response) => {
    response
      .status(201)
      .json(
        await createProduct(
          requirePermission(actor(request), "products.manage"),
          createProductInput.parse(request.body),
        ),
      );
  }),
);
router.patch(
  "/api/products/:id",
  asyncRoute(async (request, response) => {
    response.json(
      await updateProduct(
        requirePermission(actor(request), "products.manage").shopId,
        uuid.parse(request.params.id),
        productInput.parse(request.body),
      ),
    );
  }),
);
router.post(
  "/api/products/:id/archive",
  asyncRoute(async (request, response) => {
    await archiveProduct(
      requirePermission(actor(request), "products.manage").shopId,
      uuid.parse(request.params.id),
    );
    response.json({ ok: true });
  }),
);
router.get(
  "/api/products/:id/history",
  asyncRoute(async (request, response) => {
    response.json(
      await productHistory(
        requirePermission(actor(request), "stock.view").shopId,
        uuid.parse(request.params.id),
      ),
    );
  }),
);
