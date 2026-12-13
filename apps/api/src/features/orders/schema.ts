import { z } from "zod";
import { uuid } from "../../shared/http.js";

export const orderInput = z.object({
  customerName: z.string().trim().max(120).default(""),
  items: z
    .array(
      z.object({
        productId: uuid,
        quantity: z.number().int().positive().max(1_000_000),
      }),
    )
    .min(1)
    .max(100),
});
