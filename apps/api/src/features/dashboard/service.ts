import { pool } from "../../shared/db.js";
import { HttpError } from "../../shared/http.js";

export async function getDashboard(shopId: string, from: string, to: string) {
  if (from > to)
    throw new HttpError(400, "Start date must come before end date");
  const [lowStock, recentOrders, recentMovements, summary] = await Promise.all([
    pool.query(
      `SELECT p.id,p.name,p.sku,p.reorder_threshold,COALESCE(SUM(m.delta),0)::int AS quantity
       FROM products p LEFT JOIN inventory_movements m ON m.product_id=p.id AND m.shop_id=p.shop_id
       WHERE p.shop_id=$1 AND p.archived_at IS NULL GROUP BY p.id
       HAVING COALESCE(SUM(m.delta),0)<=p.reorder_threshold ORDER BY quantity,p.name LIMIT 100`,
      [shopId],
    ),
    pool.query(
      "SELECT id,reference,status,created_at FROM orders WHERE shop_id=$1 ORDER BY created_at DESC LIMIT 5",
      [shopId],
    ),
    pool.query(
      `SELECT m.id,m.kind,m.delta,m.reason,m.created_at,p.name AS product_name,u.name AS actor_name
       FROM inventory_movements m JOIN products p ON p.id=m.product_id JOIN users u ON u.id=m.actor_id
       WHERE m.shop_id=$1 ORDER BY m.created_at DESC,m.id DESC LIMIT 5`,
      [shopId],
    ),
    pool.query(
      `SELECT
       (SELECT COALESCE(SUM(i.quantity*i.unit_price_minor),0)::bigint FROM orders o JOIN order_items i ON i.order_id=o.id AND i.shop_id=o.shop_id WHERE o.shop_id=$1 AND o.status='completed' AND o.completed_at >= $2::date AND o.completed_at < ($3::date + interval '1 day')) AS sales_minor,
       (SELECT COUNT(*)::int FROM orders WHERE shop_id=$1 AND status='completed' AND completed_at >= $2::date AND completed_at < ($3::date + interval '1 day')) AS completed_orders,
       (SELECT COALESCE(SUM(delta),0)::int FROM inventory_movements WHERE shop_id=$1 AND created_at >= $2::date AND created_at < ($3::date + interval '1 day')) AS stock_change`,
      [shopId, from, to],
    ),
  ]);
  return {
    from,
    to,
    lowStock: lowStock.rows,
    recentOrders: recentOrders.rows,
    recentMovements: recentMovements.rows,
    summary: summary.rows[0],
  };
}
