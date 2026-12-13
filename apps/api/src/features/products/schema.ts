import { z } from "zod";

const money = z.number().int().min(0).max(1_000_000_000);
export const productInput = z.object({
  name: z.string().trim().min(1).max(120),
  sku: z.string().trim().min(1).max(80),
  category: z.string().trim().max(80).default(""),
  description: z.string().trim().max(1000).default(""),
  brand: z.string().trim().max(80).default(""),
  unit: z.string().trim().min(1).max(40).default("piece"),
  supplier: z.string().trim().max(120).default(""),
  storageLocation: z.string().trim().max(120).default(""),
  priceMinor: money,
  costMinor: money,
  reorderThreshold: z.number().int().min(0).max(1_000_000),
  barcode: z.string().trim().max(80).nullable().optional(),
});

export const createProductInput = productInput.extend({
  initialQuantity: z.number().int().min(0).max(1_000_000).default(0),
});
