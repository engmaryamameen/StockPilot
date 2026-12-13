import { z } from "zod";
import { HttpError } from "./http.js";
import type { Actor } from "./session.js";

export const permissionValues = [
  "dashboard.view",
  "products.view",
  "products.manage",
  "stock.view",
  "stock.manage",
  "orders.view",
  "orders.manage",
] as const;

export type Permission = (typeof permissionValues)[number];
export const staffPermissions = z
  .array(z.enum(permissionValues))
  .max(permissionValues.length)
  .superRefine((values, context) => {
    const granted = new Set(values);
    if (granted.size !== values.length)
      context.addIssue({
        code: "custom",
        message: "Choose each permission only once",
      });
    for (const domain of ["products", "stock", "orders"] as const) {
      if (granted.has(`${domain}.manage`) && !granted.has(`${domain}.view`))
        context.addIssue({
          code: "custom",
          message: `Managing ${domain} requires view access`,
        });
    }
    if (
      (granted.has("stock.manage") || granted.has("orders.manage")) &&
      !granted.has("products.view")
    )
      context.addIssue({
        code: "custom",
        message: "Recording stock or orders requires product access",
      });
  });

export function can(actor: Actor, permission: Permission): boolean {
  return actor.role === "owner" || actor.permissions.includes(permission);
}

export function requirePermission(actor: Actor, permission: Permission): Actor {
  if (!can(actor, permission))
    throw new HttpError(
      403,
      "You do not have permission to perform this action",
    );
  return actor;
}
