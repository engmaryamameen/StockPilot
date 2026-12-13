import { Router } from "express";
import { asyncRoute } from "../../shared/http.js";
import { actor } from "../../shared/session.js";
import { stockInput } from "./schema.js";
import { recordStock } from "./service.js";

export const router = Router();

router.post(
  "/api/stock",
  asyncRoute(async (request, response) => {
    const result = await recordStock(
      actor(request),
      stockInput.parse(request.body),
    );
    response.status(201).json(result);
  }),
);
