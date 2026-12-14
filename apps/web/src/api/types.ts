import type { Permission } from "../shared/permissions";

export type Me = {
  id: string;
  shopId: string;
  role: "owner" | "staff";
  name: string;
  avatarVersion?: number | null;
  shopName: string;
  currency: string;
  permissions: Permission[];
};
export type Product = {
  id: string;
  name: string;
  sku: string;
  category: string;
  description: string;
  brand: string;
  unit: string;
  supplier: string;
  storage_location: string;
  price_minor: number;
  cost_minor: number;
  reorder_threshold: number;
  barcode: string | null;
  quantity: number;
  archived_at: string | null;
};
export type Page<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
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
    low_stock_count: number;
  };
  orderStatus: {
    draft: number;
    completed: number;
    cancelled: number;
  };
  trend: {
    from: string;
    to: string;
    sales_minor: string;
    completed_orders: number;
    received_units: number;
    removed_units: number;
  }[];
};
export type Tab =
  "overview" | "products" | "stock" | "orders" | "team" | "profile";

export type StaffMember = {
  id: string;
  name: string;
  email: string;
  avatarVersion: number | null;
  role: "owner" | "staff";
  active: boolean;
  permissions: Permission[];
};

export type PendingInvitation = {
  id: string;
  email: string;
  created_at: string;
  expires_at: string;
};
