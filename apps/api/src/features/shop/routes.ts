import { Router } from "express";
import { asyncRoute } from "../../shared/http.js";
import { owner } from "../../shared/session.js";
import { shopDetailsInput } from "./schema.js";
import { getShopDetails, updateShopDetails } from "./service.js";

export const router = Router();

router.get(
  "/api/shop",
  asyncRoute(async (request, response) => {
    response.json(await getShopDetails(owner(request).shopId));
  }),
);

router.patch(
  "/api/shop",
  asyncRoute(async (request, response) => {
    const current = owner(request);
    response.json(
      await updateShopDetails(
        current.shopId,
        shopDetailsInput.parse(request.body),
      ),
    );
  }),
);
