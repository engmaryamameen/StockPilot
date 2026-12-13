import { z } from "zod";
import { staffPermissions } from "../../shared/permissions.js";

export const invitationInput = z.object({
  email: z.email().transform((value) => value.toLowerCase()),
  permissions: staffPermissions,
});
export const acceptInput = z.object({
  token: z.string().length(64),
  name: z.string().trim().min(1).max(120),
  password: z.string().min(8).max(200),
});
export const accessInput = z
  .object({
    active: z.boolean().optional(),
    permissions: staffPermissions.optional(),
  })
  .refine(
    (value) => value.active !== undefined || value.permissions !== undefined,
    {
      message: "Choose an access change",
    },
  );
