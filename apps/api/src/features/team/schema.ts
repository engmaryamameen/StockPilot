import { z } from "zod";

export const invitationInput = z.object({
  email: z.email().transform((value) => value.toLowerCase()),
});
export const acceptInput = z.object({
  token: z.string().length(64),
  name: z.string().trim().min(1).max(120),
  password: z.string().min(8).max(200),
});
export const accessInput = z.object({ active: z.boolean() });
