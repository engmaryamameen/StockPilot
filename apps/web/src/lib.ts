export type Me = {
  id: string;
  shopId: string;
  role: "owner" | "staff";
  name: string;
  shopName: string;
  currency: "PKR" | "USD";
};
export type Product = {
  id: string;
  name: string;
  sku: string;
  category: string;
  price_minor: number;
  cost_minor: number;
  reorder_threshold: number;
  barcode: string | null;
  quantity: number;
  archived_at: string | null;
};
export type Order = {
  id: string;
  reference: string;
  status: "draft" | "completed" | "cancelled";
  customer_name: string;
  created_at: string;
  total_minor: number;
};
export type Movement = {
  id: string;
  kind: string;
  delta: number;
  reason: string;
  created_at: string;
  product_name: string;
  actor_name: string;
  order_reference?: string;
};
export type Dashboard = {
  from: string;
  to: string;
  lowStock: Product[];
  recentOrders: Order[];
  recentMovements: Movement[];
  summary: {
    sales_minor: string;
    completed_orders: number;
    stock_change: number;
  };
};
export type Tab = "overview" | "products" | "stock" | "orders" | "team";
export async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch("/api" + path, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}
export const send = <T>(path: string, body: unknown, method = "POST") =>
  api<T>(path, { method, body: JSON.stringify(body) });
export const fmt = (n: number | string, currency: "PKR" | "USD") =>
  new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(n) / 100);
export const date = (v: string) =>
  new Date(v).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
