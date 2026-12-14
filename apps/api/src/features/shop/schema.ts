import { z } from "zod";

export const shopDetailsInput = z.object({
  name: z.string().trim().min(1).max(120),
  contactEmail: z
    .string()
    .trim()
    .max(254)
    .refine((value) => !value || z.email().safeParse(value).success, {
      message: "Enter a valid contact email address",
    }),
  phone: z.string().trim().max(40),
  address: z.string().trim().max(300),
});

export type ShopDetailsInput = z.infer<typeof shopDetailsInput>;
