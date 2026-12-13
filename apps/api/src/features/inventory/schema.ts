import { z } from "zod";
import { uuid } from "../../shared/http.js";

export const stockInput = z.object({
  productId: uuid,
  kind: z.enum(["received", "sale", "return", "damaged", "correction"]),
  quantity: z.number().int().positive().max(1_000_000),
  direction: z.enum(["increase", "decrease"]).optional(),
  reason: z.string().trim().min(1).max(500),
});
