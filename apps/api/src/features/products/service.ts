import type { z } from "zod";
import { pool, transaction } from "../../shared/db.js";
import { HttpError } from "../../shared/http.js";
import type { Actor } from "../../shared/session.js";
import { insertMovement } from "../inventory/service.js";
import { createProductInput, productInput } from "./schema.js";
import { pageResult, type PageQuery } from "../../shared/pagination.js";

type ProductInput = z.infer<typeof productInput>;
type CreateProductInput = z.infer<typeof createProductInput>;
type ProductSort = {
  sortBy:
    "created" | "name" | "sku" | "category" | "price" | "quantity" | "status";
  sortDirection: "asc" | "desc";
};

const productSortExpressions: Record<ProductSort["sortBy"], string> = {
  created: "p.created_at",
  name: "LOWER(p.name)",
  sku: "LOWER(p.sku)",
  category: "LOWER(p.category)",
  price: "p.price_minor",
  quantity: "COALESCE(SUM(m.delta),0)",
  status:
    "CASE WHEN COALESCE(SUM(m.delta),0) <= p.reorder_threshold THEN 0 ELSE 1 END",
};

export async function listProducts(
  shopId: string,
  search: string,
  includeArchived: boolean,
  page: PageQuery,
  sort: ProductSort = { sortBy: "name", sortDirection: "asc" },
) {
  const filter = `p.shop_id=$1 AND ($2::boolean OR p.archived_at IS NULL)
       AND (p.name ILIKE $3 OR p.sku ILIKE $3 OR p.category ILIKE $3 OR p.brand ILIKE $3 OR p.barcode ILIKE $3)`;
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
     GROUP BY p.id ORDER BY ${productSortExpressions[sort.sortBy]} ${sort.sortDirection === "asc" ? "ASC" : "DESC"},p.id ${sort.sortDirection === "asc" ? "ASC" : "DESC"} LIMIT $4 OFFSET $5`,
      [...params, page.pageSize, (page.page - 1) * page.pageSize],
    ),
  ]);
  return pageResult(result.rows, count.rows[0].total, page);
}

export async function createProduct(actor: Actor, input: CreateProductInput) {
  return transaction(async (client) => {
    const result = await client.query(
      `INSERT INTO products
       (shop_id,name,sku,category,description,brand,unit,supplier,storage_location,price_minor,cost_minor,reorder_threshold,barcode)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
      [
        actor.shopId,
        input.name,
        input.sku,
        input.category,
        input.description,
        input.brand,
        input.unit,
        input.supplier,
        input.storageLocation,
        input.priceMinor,
        input.costMinor,
        input.reorderThreshold,
        input.barcode || null,
      ],
    );
    const product = result.rows[0];
    if (input.initialQuantity > 0) {
      await insertMovement(client, {
        shopId: actor.shopId,
        productId: product.id,
        actorId: actor.id,
        kind: "received",
        delta: input.initialQuantity,
        reason: "Opening stock",
      });
    }
    return { ...product, quantity: input.initialQuantity };
  });
}

export async function updateProduct(
  shopId: string,
  id: string,
  input: ProductInput,
) {
  return transaction(async (client) => {
    const existing = await client.query<{ unit: string }>(
      "SELECT unit FROM products WHERE id=$1 AND shop_id=$2 AND archived_at IS NULL FOR UPDATE",
      [id, shopId],
    );
    if (!existing.rowCount) throw new HttpError(404, "Product not found");
    if (existing.rows[0].unit !== input.unit) {
      const movements = await client.query(
        "SELECT 1 FROM inventory_movements WHERE product_id=$1 AND shop_id=$2 LIMIT 1",
        [id, shopId],
      );
      if (movements.rowCount)
        throw new HttpError(409, "The unit cannot change after stock activity");
    }

    const result = await client.query(
      `UPDATE products SET name=$3,sku=$4,category=$5,description=$6,brand=$7,unit=$8,supplier=$9,
       storage_location=$10,price_minor=$11,cost_minor=$12,reorder_threshold=$13,barcode=$14
       WHERE id=$1 AND shop_id=$2 AND archived_at IS NULL RETURNING *`,
      [
        id,
        shopId,
        input.name,
        input.sku,
        input.category,
        input.description,
        input.brand,
        input.unit,
        input.supplier,
        input.storageLocation,
        input.priceMinor,
        input.costMinor,
        input.reorderThreshold,
        input.barcode || null,
      ],
    );
    return result.rows[0];
  });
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
