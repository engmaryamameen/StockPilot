import { pool } from "../../shared/db.js";
import { HttpError } from "../../shared/http.js";

export async function getDashboard(
  shopId: string,
  from: string,
  to: string,
  timeZone: string,
) {
  if (from > to)
    throw new HttpError(400, "Start date must come before end date");
  const day = 86_400_000;
  const start = Date.parse(`${from}T00:00:00Z`);
  const days = Math.round((Date.parse(`${to}T00:00:00Z`) - start) / day) + 1;
  const buckets = Math.min(days, 8);
  const trendParams = [shopId, from, to, buckets, days, timeZone];
  const bucketFor = (column: string) =>
    `LEAST($4::int - 1, FLOOR(((((${column} AT TIME ZONE $6)::date - $2::date)::numeric) * $4::numeric) / $5::numeric)::int)`;
  const rangeStart = (zoneParameter: number) =>
    `($2::date::timestamp AT TIME ZONE $${zoneParameter}::text)`;
  const rangeEnd = (zoneParameter: number) =>
    `(($3::date + 1)::timestamp AT TIME ZONE $${zoneParameter}::text)`;
  const [
    lowStock,
    recentOrders,
    recentMovements,
    summary,
    salesTrend,
    orderStatus,
    stockTrend,
  ] = await Promise.all([
    pool.query(
      `SELECT p.id,p.name,p.sku,p.reorder_threshold,COALESCE(SUM(m.delta),0)::int AS quantity,
              COUNT(*) OVER()::int AS total_count
       FROM products p LEFT JOIN inventory_movements m ON m.product_id=p.id AND m.shop_id=p.shop_id
       WHERE p.shop_id=$1 AND p.archived_at IS NULL GROUP BY p.id
       HAVING COALESCE(SUM(m.delta),0)<=p.reorder_threshold ORDER BY quantity,p.name LIMIT 20`,
      [shopId],
    ),
    pool.query(
      "SELECT id,reference,status,created_at FROM orders WHERE shop_id=$1 ORDER BY created_at DESC LIMIT 20",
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
       (SELECT COALESCE(SUM(i.quantity*i.unit_price_minor),0)::bigint FROM orders o JOIN order_items i ON i.order_id=o.id AND i.shop_id=o.shop_id WHERE o.shop_id=$1 AND o.status='completed' AND o.completed_at >= ${rangeStart(4)} AND o.completed_at < ${rangeEnd(4)}) AS sales_minor,
       (SELECT COUNT(*)::int FROM orders WHERE shop_id=$1 AND status='completed' AND completed_at >= ${rangeStart(4)} AND completed_at < ${rangeEnd(4)}) AS completed_orders,
       (SELECT COALESCE(SUM(delta),0)::int FROM inventory_movements WHERE shop_id=$1 AND created_at >= ${rangeStart(4)} AND created_at < ${rangeEnd(4)}) AS stock_change`,
      [shopId, from, to, timeZone],
    ),
    pool.query<{
      bucket: number;
      sales_minor: string;
      completed_orders: number;
    }>(
      `WITH completed AS (
         SELECT o.id,o.completed_at,COALESCE(SUM(i.quantity*i.unit_price_minor),0)::bigint AS total_minor
         FROM orders o JOIN order_items i ON i.order_id=o.id AND i.shop_id=o.shop_id
         WHERE o.shop_id=$1 AND o.status='completed'
           AND o.completed_at >= ${rangeStart(6)} AND o.completed_at < ${rangeEnd(6)}
         GROUP BY o.id
       )
       SELECT ${bucketFor("completed_at")} AS bucket,
              SUM(total_minor)::bigint AS sales_minor,COUNT(*)::int AS completed_orders
       FROM completed GROUP BY bucket`,
      trendParams,
    ),
    pool.query<{ status: string; count: number }>(
      `SELECT status,COUNT(*)::int AS count FROM orders
       WHERE shop_id=$1 AND created_at >= ${rangeStart(4)}
         AND created_at < ${rangeEnd(4)} GROUP BY status`,
      [shopId, from, to, timeZone],
    ),
    pool.query<{
      bucket: number;
      received_units: number;
      removed_units: number;
    }>(
      `SELECT ${bucketFor("created_at")} AS bucket,
              COALESCE(SUM(GREATEST(delta,0)),0)::int AS received_units,
              COALESCE(SUM(ABS(LEAST(delta,0))),0)::int AS removed_units
       FROM inventory_movements WHERE shop_id=$1
         AND created_at >= ${rangeStart(6)} AND created_at < ${rangeEnd(6)}
       GROUP BY bucket`,
      trendParams,
    ),
  ]);
  const salesByBucket = new Map(
    salesTrend.rows.map((row) => [row.bucket, row]),
  );
  const stockByBucket = new Map(
    stockTrend.rows.map((row) => [row.bucket, row]),
  );
  const isoDay = (offset: number) =>
    new Date(start + offset * day).toISOString().slice(0, 10);
  return {
    from,
    to,
    lowStock: lowStock.rows,
    recentOrders: recentOrders.rows,
    recentMovements: recentMovements.rows,
    summary: {
      ...summary.rows[0],
      low_stock_count: lowStock.rows[0]?.total_count ?? 0,
    },
    orderStatus: {
      draft: orderStatus.rows.find((row) => row.status === "draft")?.count ?? 0,
      completed:
        orderStatus.rows.find((row) => row.status === "completed")?.count ?? 0,
      cancelled:
        orderStatus.rows.find((row) => row.status === "cancelled")?.count ?? 0,
    },
    trend: Array.from({ length: buckets }, (_, index) => ({
      from: isoDay(Math.ceil((index * days) / buckets)),
      to: isoDay(Math.ceil(((index + 1) * days) / buckets) - 1),
      sales_minor: salesByBucket.get(index)?.sales_minor ?? "0",
      completed_orders: salesByBucket.get(index)?.completed_orders ?? 0,
      received_units: stockByBucket.get(index)?.received_units ?? 0,
      removed_units: stockByBucket.get(index)?.removed_units ?? 0,
    })),
  };
}
