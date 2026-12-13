import { z } from "zod";
import { uuid } from "../../shared/http.js";

export const registerInput = z.object({
  shopName: z.string().trim().min(1).max(120),
  name: z.string().trim().min(1).max(120),
  email: z.email().transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(200),
  currency: z.enum(["PKR", "USD"]),
});
export const loginInput = z.object({
  email: z.email(),
  password: z.string(),
  shopId: uuid.optional(),
});
