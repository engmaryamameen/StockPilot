import { pool } from "../../shared/db.js";
import type { ShopDetailsInput } from "./schema.js";

const fields =
  'name, currency, contact_email AS "contactEmail", phone, address';

export async function getShopDetails(shopId: string) {
  const result = await pool.query(`SELECT ${fields} FROM shops WHERE id=$1`, [
    shopId,
  ]);
  return result.rows[0];
}

export async function updateShopDetails(
  shopId: string,
  input: ShopDetailsInput,
) {
  const result = await pool.query(
    `UPDATE shops SET name=$2, contact_email=$3, phone=$4, address=$5 WHERE id=$1 RETURNING ${fields}`,
    [shopId, input.name, input.contactEmail, input.phone, input.address],
  );
  return result.rows[0];
}
