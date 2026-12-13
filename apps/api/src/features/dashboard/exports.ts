import { pool } from "../../shared/db.js";
import { toCsv } from "../../shared/csv.js";

type ProductExportRow = {
  sku: string;
  name: string;
  category: string;
  description: string;
  brand: string;
  unit: string;
  supplier: string;
  storage_location: string;
  price_minor: number;
  cost_minor: number;
  quantity: number;
  reorder_threshold: number;
  barcode: string | null;
  archived_at: Date | null;
};
type OrderExportRow = {
  reference: string;
  status: string;
  customer_name: string;
  created_at: Date;
  completed_at: Date | null;
  sku: string;
  product_name: string;
  quantity: number;
  unit_price_minor: number;
};

export async function productsCsv(shopId: string): Promise<string> {
  const result = await pool.query<ProductExportRow>(
    "SELECT p.*,COALESCE(SUM(m.delta),0)::int AS quantity FROM products p LEFT JOIN inventory_movements m ON m.product_id=p.id AND m.shop_id=p.shop_id WHERE p.shop_id=$1 GROUP BY p.id ORDER BY p.name",
    [shopId],
  );
  return toCsv([
    [
      "SKU",
      "Name",
      "Category",
      "Description",
      "Brand",
      "Unit",
      "Supplier",
      "Storage location",
      "Price minor",
      "Cost minor",
      "Quantity",
      "Reorder threshold",
      "Barcode",
      "Archived",
    ],
    ...result.rows.map((p) => [
      p.sku,
      p.name,
      p.category,
      p.description,
      p.brand,
      p.unit,
      p.supplier,
      p.storage_location,
      p.price_minor,
      p.cost_minor,
      p.quantity,
      p.reorder_threshold,
      p.barcode,
      Boolean(p.archived_at),
    ]),
  ]);
}

export async function ordersCsv(shopId: string): Promise<string> {
  const result = await pool.query<OrderExportRow>(
    "SELECT o.reference,o.status,o.customer_name,o.created_at,o.completed_at,i.sku,i.product_name,i.quantity,i.unit_price_minor FROM orders o JOIN order_items i ON i.order_id=o.id AND i.shop_id=o.shop_id WHERE o.shop_id=$1 ORDER BY o.created_at DESC",
    [shopId],
  );
  return toCsv([
    [
      "Reference",
      "Status",
      "Customer",
      "Created",
      "Completed",
      "SKU",
      "Product",
      "Quantity",
      "Unit price minor",
    ],
    ...result.rows.map((o) => [
      o.reference,
      o.status,
      o.customer_name,
      o.created_at.toISOString(),
      o.completed_at?.toISOString(),
      o.sku,
      o.product_name,
      o.quantity,
      o.unit_price_minor,
    ]),
  ]);
}
