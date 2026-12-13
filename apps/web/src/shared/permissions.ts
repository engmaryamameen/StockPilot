import type { Me, Tab } from "../api/types";

export const permissionChoices = [
  {
    key: "dashboard.view",
    label: "View overview",
    hint: "Sales, alerts, charts, and recent activity",
  },
  {
    key: "products.view",
    label: "View products",
    hint: "Catalog, prices, and product history",
  },
  {
    key: "products.manage",
    label: "Manage products",
    hint: "Add, edit, and archive products",
  },
  {
    key: "stock.view",
    label: "View stock history",
    hint: "Inventory movements",
  },
  {
    key: "stock.manage",
    label: "Record stock changes",
    hint: "Receipts, returns, and corrections",
  },
  {
    key: "orders.view",
    label: "View orders",
    hint: "Order details and status",
  },
  {
    key: "orders.manage",
    label: "Manage orders",
    hint: "Create, complete, and cancel orders",
  },
] as const;

export type Permission = (typeof permissionChoices)[number]["key"];
export const defaultStaffPermissions: Permission[] = [
  "dashboard.view",
  "products.view",
  "stock.view",
  "orders.view",
];
export const tabPermission: Partial<Record<Tab, Permission>> = {
  overview: "dashboard.view",
  products: "products.view",
  stock: "stock.view",
  orders: "orders.view",
};

export function can(me: Me, permission: Permission): boolean {
  return me.role === "owner" || me.permissions.includes(permission);
}

export function canOpenTab(me: Me, tab: Tab): boolean {
  if (tab === "team") return me.role === "owner";
  const required = tabPermission[tab];
  return !required || can(me, required);
}

export function withDependencies(values: Permission[]): Permission[] {
  const granted = new Set(values);
  for (const domain of ["products", "stock", "orders"] as const)
    if (granted.has(`${domain}.manage`)) granted.add(`${domain}.view`);
  if (granted.has("stock.manage") || granted.has("orders.manage"))
    granted.add("products.view");
  return permissionChoices
    .map(({ key }) => key)
    .filter((key) => granted.has(key));
}
