import type { z } from "zod";
import { pool } from "../../shared/db.js";
import { HttpError } from "../../shared/http.js";
import { productInput } from "./schema.js";
import { pageResult, type PageQuery } from "../../shared/pagination.js";

type ProductInput = z.infer<typeof productInput>;

export async function listProducts(
  shopId: string,
  search: string,
  includeArchived: boolean,
  page: PageQuery,
) {
  const filter = `p.shop_id=$1 AND ($2::boolean OR p.archived_at IS NULL)
       AND (p.name ILIKE $3 OR p.sku ILIKE $3 OR p.category ILIKE $3)`;
  const params = [shopId, includeArchived, `%${search}%`];
  const [count, result] = await Promise.all([
    pool.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM products p WHERE ${filter}`,
      params,
    ),
    pool.query(
      `SELECT p.*,COALESCE(SUM(m.delta),0)::int AS quantity
     FROM products p
     LEFT JOIN inventory_movements m ON m.product_id=p.id AND m.shop_id=p.shop_id
     WHERE ${filter}
     GROUP BY p.id ORDER BY p.name,p.id LIMIT $4 OFFSET $5`,
      [...params, page.pageSize, (page.page - 1) * page.pageSize],
    ),
  ]);
  return pageResult(result.rows, count.rows[0].total, page);
}

export async function createProduct(shopId: string, input: ProductInput) {
  const result = await pool.query(
    "INSERT INTO products(shop_id,name,sku,category,price_minor,cost_minor,reorder_threshold,barcode) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *",
    [
      shopId,
      input.name,
      input.sku,
      input.category,
      input.priceMinor,
      input.costMinor,
      input.reorderThreshold,
      input.barcode || null,
    ],
  );
  return result.rows[0];
}

export async function updateProduct(
  shopId: string,
  id: string,
  input: ProductInput,
) {
  const result = await pool.query(
    "UPDATE products SET name=$3,sku=$4,category=$5,price_minor=$6,cost_minor=$7,reorder_threshold=$8,barcode=$9 WHERE id=$1 AND shop_id=$2 AND archived_at IS NULL RETURNING *",
    [
      id,
      shopId,
      input.name,
      input.sku,
      input.category,
      input.priceMinor,
      input.costMinor,
      input.reorderThreshold,
      input.barcode || null,
    ],
  );
  if (!result.rowCount) throw new HttpError(404, "Product not found");
  return result.rows[0];
}

export async function archiveProduct(shopId: string, id: string) {
  const result = await pool.query(
    "UPDATE products SET archived_at=COALESCE(archived_at,now()) WHERE id=$1 AND shop_id=$2 RETURNING id",
    [id, shopId],
  );
  if (!result.rowCount) throw new HttpError(404, "Product not found");
}

export async function productHistory(shopId: string, id: string) {
  const product = await pool.query(
    "SELECT 1 FROM products WHERE id=$1 AND shop_id=$2",
    [id, shopId],
  );
  if (!product.rowCount) throw new HttpError(404, "Product not found");
  const result = await pool.query(
    "SELECT m.*,u.name AS actor_name,o.reference AS order_reference FROM inventory_movements m JOIN users u ON u.id=m.actor_id LEFT JOIN orders o ON o.id=m.order_id AND o.shop_id=m.shop_id WHERE m.shop_id=$1 AND m.product_id=$2 ORDER BY m.created_at DESC,m.id DESC LIMIT 200",
    [shopId, id],
  );
  return result.rows;
}
