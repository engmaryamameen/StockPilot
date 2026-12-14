import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import pg from "pg";

config({ path: fileURLToPath(new URL("../../../../.env", import.meta.url)) });
const port = 4100 + Math.floor(Math.random() * 1000);
const base = `http://127.0.0.1:${port}/api`;
const server = spawn(process.execPath, ["--import", "tsx", "src/server.ts"], {
  cwd: process.cwd(),
  env: {
    ...process.env,
    PORT: String(port),
    NODE_ENV: "test",
    MAIL_PROVIDER: "link",
    TEST_RUN_ID: randomUUID(),
  },
  stdio: ["ignore", "pipe", "pipe"],
});
let serverErrors = "";
server.stderr.on("data", (chunk) => {
  serverErrors += chunk.toString();
});
after(() => server.kill());
before(async () => {
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      if ((await fetch(base + "/health")).ok) return;
    } catch {
      /* Server still starting. */
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`API did not start: ${serverErrors}`);
});

type Product = { id: string; sku: string; quantity: number };
type Order = {
  id: string;
  status: string;
  items: { product_name: string; unit_price_minor: number }[];
};
type Staff = { id: string; role: string; active: boolean };

async function request<T = unknown>(
  path: string,
  method = "GET",
  body?: unknown,
  cookie = "",
) {
  const response = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return {
    status: response.status,
    body: (await response.json()) as T,
    cookie: response.headers.get("set-cookie")?.split(";")[0] || "",
  };
}

async function owner() {
  const result = await request("/auth/register", "POST", {
    name: "Owner",
    shopName: "Test Shop",
    email: `test-${randomUUID()}@example.test`,
    password: "safe-password-123",
    currency: "PKR",
  });
  assert.equal(result.status, 201);
  assert.ok(result.cookie);
  return result.cookie;
}

async function product(cookie: string) {
  const result = await request<Product>(
    "/products",
    "POST",
    {
      name: "Cable",
      sku: `SKU-${randomUUID()}`,
      category: "Accessories",
      priceMinor: 1250,
      costMinor: 500,
      reorderThreshold: 1,
    },
    cookie,
  );
  assert.equal(result.status, 201);
  return result.body;
}

async function receive(cookie: string, productId: string, quantity: number) {
  const result = await request<{ quantity: number }>(
    "/stock",
    "POST",
    {
      productId,
      kind: "received",
      quantity,
      reason: "Supplier receipt",
    },
    cookie,
  );
  assert.equal(result.status, 201);
  assert.equal(result.body.quantity, quantity);
}

async function draft(cookie: string, productId: string) {
  const result = await request<Order>(
    "/orders",
    "POST",
    {
      customerName: "Walk-in",
      items: [{ productId, quantity: 1 }],
    },
    cookie,
  );
  assert.equal(result.status, 201);
  return result.body.id;
}

async function quantity(cookie: string, productId: string) {
  const result = await request<{ items: Product[] }>(
    "/products?archived=true",
    "GET",
    undefined,
    cookie,
  );
  return result.body.items.find((item) => item.id === productId)?.quantity;
}

test("product details and opening stock persist without bypassing the ledger", async () => {
  const cookie = await owner();
  const sku = `BOX-${randomUUID()}`;
  const created = await request<{
    id: string;
    quantity: number;
    description: string;
    brand: string;
    unit: string;
    supplier: string;
    storage_location: string;
  }>(
    "/products",
    "POST",
    {
      name: "Storage box",
      sku,
      barcode: "8901234567890",
      category: "Home",
      brand: "Acme",
      description: "Clear lid, medium size",
      unit: "box",
      supplier: "Local wholesaler",
      storageLocation: "Aisle 2",
      priceMinor: 1200,
      costMinor: 700,
      reorderThreshold: 3,
      initialQuantity: 8,
    },
    cookie,
  );
  assert.equal(created.status, 201);
  assert.equal(created.body.quantity, 8);
  assert.equal(created.body.description, "Clear lid, medium size");
  assert.equal(created.body.brand, "Acme");
  assert.equal(created.body.unit, "box");
  assert.equal(created.body.supplier, "Local wholesaler");
  assert.equal(created.body.storage_location, "Aisle 2");
  assert.equal(await quantity(cookie, created.body.id), 8);

  const history = await request<{ delta: number; reason: string }[]>(
    `/products/${created.body.id}/history`,
    "GET",
    undefined,
    cookie,
  );
  assert.equal(history.status, 200);
  assert.equal(history.body.length, 1);
  assert.equal(history.body[0].delta, 8);
  assert.equal(history.body[0].reason, "Opening stock");

  const updatedInput = {
    name: "Storage box",
    sku,
    barcode: "8901234567890",
    category: "Home",
    brand: "Acme",
    description: "Clear lid, large size",
    unit: "box",
    supplier: "New wholesaler",
    storageLocation: "Aisle 3",
    priceMinor: 1400,
    costMinor: 700,
    reorderThreshold: 3,
  };
  const updated = await request<{ description: string; supplier: string }>(
    `/products/${created.body.id}`,
    "PATCH",
    updatedInput,
    cookie,
  );
  assert.equal(updated.status, 200);
  assert.equal(updated.body.description, "Clear lid, large size");
  assert.equal(updated.body.supplier, "New wholesaler");
  assert.equal(await quantity(cookie, created.body.id), 8);
  assert.equal(
    (
      await request(
        `/products/${created.body.id}`,
        "PATCH",
        { ...updatedInput, unit: "pack" },
        cookie,
      )
    ).status,
    409,
  );
});

test("dashboard charts reconcile across shops and local time zones", async () => {
  const firstShop = await owner();
  const secondShop = await owner();
  const item = await product(firstShop);
  await receive(firstShop, item.id, 3);
  const completed = await draft(firstShop, item.id);
  await draft(firstShop, item.id);
  assert.equal(
    (
      await request(
        `/orders/${completed}/complete`,
        "POST",
        undefined,
        firstShop,
      )
    ).status,
    200,
  );

  const today = new Date().toISOString().slice(0, 10);
  const path = `/dashboard?from=${today}&to=${today}`;
  type DashboardResult = {
    summary: {
      sales_minor: string;
      completed_orders: number;
      stock_change: number;
      low_stock_count: number;
    };
    orderStatus: { draft: number; completed: number; cancelled: number };
    trend: {
      from: string;
      to: string;
      sales_minor: string;
      completed_orders: number;
      received_units: number;
      removed_units: number;
    }[];
  };
  const first = await request<DashboardResult>(
    path,
    "GET",
    undefined,
    firstShop,
  );
  assert.equal(first.status, 200);
  assert.deepEqual(first.body.orderStatus, {
    draft: 1,
    completed: 1,
    cancelled: 0,
  });
  assert.equal(first.body.trend.length, 1);
  assert.equal(first.body.trend[0].from, today);
  assert.equal(first.body.trend[0].to, today);
  assert.equal(first.body.trend[0].sales_minor, "1250");
  assert.equal(first.body.trend[0].completed_orders, 1);
  assert.equal(first.body.trend[0].received_units, 3);
  assert.equal(first.body.trend[0].removed_units, 1);
  assert.equal(first.body.summary.sales_minor, first.body.trend[0].sales_minor);
  assert.equal(
    first.body.summary.completed_orders,
    first.body.trend[0].completed_orders,
  );
  assert.equal(first.body.summary.stock_change, 2);
  assert.equal(first.body.summary.low_stock_count, 0);

  const thirtyDaysAgo = new Date(Date.now() - 29 * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const grouped = await request<DashboardResult>(
    `/dashboard?from=${thirtyDaysAgo}&to=${today}`,
    "GET",
    undefined,
    firstShop,
  );
  assert.equal(grouped.status, 200);
  assert.equal(grouped.body.trend.length, 8);
  assert.equal(
    grouped.body.trend.reduce(
      (sum, point) => sum + Number(point.sales_minor),
      0,
    ),
    Number(grouped.body.summary.sales_minor),
  );
  assert.equal(
    grouped.body.trend.reduce(
      (sum, point) => sum + point.received_units - point.removed_units,
      0,
    ),
    grouped.body.summary.stock_change,
  );

  const second = await request<DashboardResult>(
    path,
    "GET",
    undefined,
    secondShop,
  );
  assert.equal(second.status, 200);
  assert.equal(second.body.summary.sales_minor, "0");
  assert.deepEqual(second.body.orderStatus, {
    draft: 0,
    completed: 0,
    cancelled: 0,
  });
  assert.equal(second.body.trend[0].received_units, 0);

  const database = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const instant = "2026-12-13T22:00:00Z";
    await database.query(
      "UPDATE orders SET created_at=$2, completed_at=$2 WHERE id=$1",
      [completed, instant],
    );
    await database.query(
      "UPDATE inventory_movements SET created_at=$2 WHERE product_id=$1",
      [item.id, instant],
    );
  } finally {
    await database.end();
  }

  type Summary = {
    summary: {
      sales_minor: string;
      completed_orders: number;
      stock_change: number;
    };
    trend: {
      sales_minor: string;
      received_units: number;
      removed_units: number;
    }[];
  };
  const local = await request<Summary>(
    "/dashboard?from=2026-12-14&to=2026-12-14&timeZone=Asia/Karachi",
    "GET",
    undefined,
    firstShop,
  );
  assert.equal(local.status, 200);
  assert.equal(local.body.summary.sales_minor, "1250");
  assert.equal(local.body.summary.completed_orders, 1);
  assert.equal(local.body.summary.stock_change, 2);
  assert.equal(local.body.trend[0].sales_minor, "1250");
  assert.equal(local.body.trend[0].received_units, 3);
  assert.equal(local.body.trend[0].removed_units, 1);

  const utc = await request<Summary>(
    "/dashboard?from=2026-12-14&to=2026-12-14&timeZone=UTC",
    "GET",
    undefined,
    firstShop,
  );
  assert.equal(utc.status, 200);
  assert.equal(utc.body.summary.sales_minor, "0");
  assert.equal(utc.body.summary.completed_orders, 0);
  assert.equal(utc.body.summary.stock_change, 0);

  assert.equal(
    (
      await request(
        "/dashboard?from=2026-12-14&to=2026-12-14&timeZone=invalid-zone",
        "GET",
        undefined,
        firstShop,
      )
    ).status,
    400,
  );
});

test("drafts respect available stock and only one simultaneous sale can take the last unit", async () => {
  const cookie = await owner();
  const item = await product(cookie);
  await receive(cookie, item.id, 1);
  const rejected = await request<{ error: string }>(
    "/orders",
    "POST",
    { customerName: "Walk-in", items: [{ productId: item.id, quantity: 2 }] },
    cookie,
  );
  assert.equal(rejected.status, 409);
  assert.match(rejected.body.error, /Cable: 1 available, 2 needed/);
  assert.equal(
    (await request<{ total: number }>("/orders", "GET", undefined, cookie)).body
      .total,
    0,
  );
  assert.equal(await quantity(cookie, item.id), 1);
  const [first, second] = await Promise.all([
    draft(cookie, item.id),
    draft(cookie, item.id),
  ]);
  const results = await Promise.all([
    request(`/orders/${first}/complete`, "POST", undefined, cookie),
    request(`/orders/${second}/complete`, "POST", undefined, cookie),
  ]);
  assert.deepEqual(results.map((result) => result.status).sort(), [200, 409]);
  assert.equal(await quantity(cookie, item.id), 0);
  assert.equal(
    (
      await request(
        "/stock",
        "POST",
        { productId: item.id, kind: "sale", quantity: 1, reason: "Too many" },
        cookie,
      )
    ).status,
    409,
  );
});

test("completion and cancellation retries change stock once; order prices stay fixed", async () => {
  const cookie = await owner();
  const item = await product(cookie);
  await receive(cookie, item.id, 2);
  const orderId = await draft(cookie, item.id);
  assert.equal(
    (await request(`/orders/${orderId}/complete`, "POST", undefined, cookie))
      .status,
    200,
  );
  assert.equal(
    (await request(`/orders/${orderId}/complete`, "POST", undefined, cookie))
      .status,
    200,
  );
  assert.equal(await quantity(cookie, item.id), 1);
  assert.equal(
    (
      await request(
        `/products/${item.id}`,
        "PATCH",
        {
          name: "Cable v2",
          sku: item.sku,
          category: "Accessories",
          priceMinor: 9999,
          costMinor: 500,
          reorderThreshold: 1,
        },
        cookie,
      )
    ).status,
    200,
  );
  const order = await request<Order>(
    `/orders/${orderId}`,
    "GET",
    undefined,
    cookie,
  );
  assert.equal(order.body.items[0].unit_price_minor, 1250);
  assert.equal(order.body.items[0].product_name, "Cable");
  assert.equal(
    (await request(`/products/${item.id}/archive`, "POST", undefined, cookie))
      .status,
    200,
  );
  assert.equal(
    (await request<Order>(`/orders/${orderId}`, "GET", undefined, cookie)).body
      .items[0].product_name,
    "Cable",
  );
  assert.equal(
    (await request(`/orders/${orderId}/cancel`, "POST", undefined, cookie))
      .status,
    200,
  );
  assert.equal(
    (await request(`/orders/${orderId}/cancel`, "POST", undefined, cookie))
      .status,
    200,
  );
  assert.equal(await quantity(cookie, item.id), 2);
});

test("shop records are isolated and deactivated staff lose access", async () => {
  const firstShop = await owner();
  const secondShop = await owner();
  const item = await product(firstShop);
  assert.deepEqual(
    (
      await request<{ items: Product[] }>(
        "/products",
        "GET",
        undefined,
        secondShop,
      )
    ).body.items,
    [],
  );
  assert.equal(
    (
      await request(
        "/stock",
        "POST",
        {
          productId: item.id,
          kind: "received",
          quantity: 1,
          reason: "Wrong shop",
        },
        secondShop,
      )
    ).status,
    404,
  );
  const invitedEmail = `staff-${randomUUID()}@example.test`;
  const invite = await request<{ inviteUrl: string; emailSent: boolean }>(
    "/invitations",
    "POST",
    {
      email: invitedEmail,
      permissions: [
        "dashboard.view",
        "products.view",
        "products.manage",
        "stock.view",
        "stock.manage",
        "orders.view",
        "orders.manage",
      ],
    },
    firstShop,
  );
  assert.equal(invite.status, 201);
  assert.equal(invite.body.emailSent, false);
  assert.equal(
    (
      await request(
        "/invitations",
        "POST",
        { email: invitedEmail, permissions: ["dashboard.view"] },
        firstShop,
      )
    ).status,
    201,
  );
  const pending = await request<
    { email: string; created_at: string; expires_at: string }[]
  >("/invitations", "GET", undefined, firstShop);
  assert.equal(pending.status, 200);
  assert.equal(pending.body.length, 1);
  assert.equal(pending.body[0].email, invitedEmail);
  assert.equal("token_hash" in pending.body[0], false);
  assert.deepEqual(
    (await request<unknown[]>("/invitations", "GET", undefined, secondShop))
      .body,
    [],
  );
  const token = new URL(invite.body.inviteUrl).searchParams.get("invite");
  const accepted = await request("/invitations/accept", "POST", {
    token,
    name: "Staff",
    password: "safe-password-123",
  });
  assert.equal(accepted.status, 201);
  assert.deepEqual(
    (await request<unknown[]>("/invitations", "GET", undefined, firstShop))
      .body,
    [],
  );
  assert.equal(
    (await request("/invitations", "GET", undefined, accepted.cookie)).status,
    403,
  );
  assert.equal(
    (await request("/staff", "GET", undefined, accepted.cookie)).status,
    403,
  );
  const members = await request<Staff[]>("/staff", "GET", undefined, firstShop);
  const staff = members.body.find((member) => member.role === "staff");
  assert.ok(staff);
  assert.equal(
    (await request(`/staff/${staff.id}`, "PATCH", { active: false }, firstShop))
      .status,
    200,
  );
  assert.equal(
    (await request("/me", "GET", undefined, accepted.cookie)).status,
    401,
  );
});

test("staff permissions are copied from invitations and enforced on each request", async () => {
  const shopOwner = await owner();
  const item = await product(shopOwner);
  const invitation = await request<{ inviteUrl: string }>(
    "/invitations",
    "POST",
    {
      email: `limited-${randomUUID()}@example.test`,
      permissions: ["products.view", "orders.view"],
    },
    shopOwner,
  );
  assert.equal(invitation.status, 201);
  const token = new URL(invitation.body.inviteUrl).searchParams.get("invite");
  const accepted = await request("/invitations/accept", "POST", {
    token,
    name: "Limited staff",
    password: "safe-password-123",
  });
  assert.equal(accepted.status, 201);
  const staffCookie = accepted.cookie;
  const me = await request<{ permissions: string[] }>(
    "/me",
    "GET",
    undefined,
    staffCookie,
  );
  assert.deepEqual(me.body.permissions, ["products.view", "orders.view"]);
  assert.equal(
    (await request("/products", "GET", undefined, staffCookie)).status,
    200,
  );
  assert.equal(
    (await request("/orders", "GET", undefined, staffCookie)).status,
    200,
  );
  assert.equal(
    (await request("/dashboard", "GET", undefined, staffCookie)).status,
    403,
  );
  assert.equal(
    (await request("/stock/history", "GET", undefined, staffCookie)).status,
    403,
  );
  assert.equal(
    (await request("/products", "POST", { name: "Denied" }, staffCookie))
      .status,
    403,
  );
  assert.equal(
    (await request("/stock", "POST", { productId: item.id }, staffCookie))
      .status,
    403,
  );
  assert.equal(
    (await request("/orders", "POST", { customerName: "Denied" }, staffCookie))
      .status,
    403,
  );
  assert.equal(
    (await request("/export/products.csv", "GET", undefined, staffCookie))
      .status,
    403,
  );
  const members = await request<(Staff & { permissions: string[] })[]>(
    "/staff",
    "GET",
    undefined,
    shopOwner,
  );
  const limited = members.body.find((member) => member.role === "staff");
  assert.ok(limited);
  assert.deepEqual(limited.permissions, ["products.view", "orders.view"]);
  assert.equal(
    (
      await request(
        `/staff/${limited.id}`,
        "PATCH",
        {
          permissions: [
            "dashboard.view",
            "products.view",
            "products.manage",
            "orders.view",
            "orders.manage",
          ],
        },
        shopOwner,
      )
    ).status,
    200,
  );
  assert.equal(
    (await request("/dashboard", "GET", undefined, staffCookie)).status,
    200,
  );
  assert.equal(
    (await request("/stock/history", "GET", undefined, staffCookie)).status,
    403,
  );
  assert.equal(
    (
      await request(
        "/products",
        "POST",
        {
          name: "New cable",
          sku: `NEW-${randomUUID()}`,
          priceMinor: 100,
          costMinor: 50,
          reorderThreshold: 0,
        },
        staffCookie,
      )
    ).status,
    201,
  );
  await receive(shopOwner, item.id, 1);
  assert.equal(
    (
      await request(
        "/orders",
        "POST",
        {
          customerName: "Walk-in",
          items: [{ productId: item.id, quantity: 1 }],
        },
        staffCookie,
      )
    ).status,
    201,
  );
  assert.equal(
    (
      await request(
        `/staff/${limited.id}`,
        "PATCH",
        { permissions: [] },
        shopOwner,
      )
    ).status,
    200,
  );
  assert.equal(
    (await request("/products", "GET", undefined, staffCookie)).status,
    403,
  );
  assert.equal(
    (await request("/me", "GET", undefined, staffCookie)).status,
    200,
  );
  assert.equal(
    (await request("/products", "GET", undefined, shopOwner)).status,
    200,
  );
});

test("invalid permission dependencies are rejected before creating an invitation", async () => {
  const shopOwner = await owner();
  const result = await request(
    "/invitations",
    "POST",
    {
      email: `invalid-${randomUUID()}@example.test`,
      permissions: ["orders.manage"],
    },
    shopOwner,
  );
  assert.equal(result.status, 400);
});

test("SKU uniqueness is scoped to a shop", async () => {
  const cookie = await owner();
  const item = await product(cookie);
  const duplicate = await request(
    "/products",
    "POST",
    {
      name: "Other",
      sku: item.sku,
      category: "",
      priceMinor: 100,
      costMinor: 50,
      reorderThreshold: 0,
    },
    cookie,
  );
  assert.equal(duplicate.status, 409);
});

test("product and order lists return bounded pages with stable totals", async () => {
  const cookie = await owner();
  const items = await Promise.all([
    product(cookie),
    product(cookie),
    product(cookie),
  ]);
  const first = await request<{
    items: Product[];
    total: number;
    page: number;
  }>("/products?page=1&pageSize=2", "GET", undefined, cookie);
  const second = await request<{
    items: Product[];
    total: number;
    page: number;
  }>("/products?page=2&pageSize=2", "GET", undefined, cookie);
  assert.equal(first.body.total, 3);
  assert.equal(first.body.items.length, 2);
  assert.equal(second.body.items.length, 1);
  assert.equal(
    new Set([...first.body.items, ...second.body.items].map((item) => item.id))
      .size,
    3,
  );
  await receive(cookie, items[0].id, 3);
  await receive(cookie, items[1].id, 1);
  const ascendingProducts = await request<{ items: Product[] }>(
    "/products?pageSize=2&sortBy=quantity&sortDirection=asc",
    "GET",
    undefined,
    cookie,
  );
  const lastProduct = await request<{ items: Product[] }>(
    "/products?page=2&pageSize=2&sortBy=quantity&sortDirection=asc",
    "GET",
    undefined,
    cookie,
  );
  assert.deepEqual(
    [...ascendingProducts.body.items, ...lastProduct.body.items].map(
      (item) => item.quantity,
    ),
    [0, 1, 3],
  );
  const descendingProducts = await request<{ items: Product[] }>(
    "/products?sortBy=quantity&sortDirection=desc",
    "GET",
    undefined,
    cookie,
  );
  assert.deepEqual(
    descendingProducts.body.items.map((item) => item.quantity),
    [3, 1, 0],
  );
  await receive(cookie, items[2].id, 1);
  await Promise.all(items.map((item) => draft(cookie, item.id)));
  const orders = await request<{ items: Order[]; total: number }>(
    "/orders?page=2&pageSize=2",
    "GET",
    undefined,
    cookie,
  );
  assert.equal(orders.body.total, 3);
  assert.equal(orders.body.items.length, 1);
  const sortedOrders = await request<{ items: { reference: string }[] }>(
    "/orders?sortBy=reference&sortDirection=asc",
    "GET",
    undefined,
    cookie,
  );
  assert.deepEqual(
    sortedOrders.body.items.map((item) => item.reference),
    sortedOrders.body.items.map((item) => item.reference).sort(),
  );
  assert.equal(
    (await request("/products?pageSize=101", "GET", undefined, cookie)).status,
    400,
  );
  assert.equal(
    (await request("/products?sortBy=unknown", "GET", undefined, cookie))
      .status,
    400,
  );
  assert.equal(
    (await request("/orders?sortDirection=sideways", "GET", undefined, cookie))
      .status,
    400,
  );
});

test("order search matches references and customers within a shop", async () => {
  const firstShop = await owner();
  const secondShop = await owner();
  const firstProduct = await product(firstShop);
  const secondProduct = await product(secondShop);
  await receive(firstShop, firstProduct.id, 1);
  await receive(secondShop, secondProduct.id, 1);
  const customerName = `Customer-${randomUUID()}`;
  const created = await request<{ reference: string }>(
    "/orders",
    "POST",
    { customerName, items: [{ productId: firstProduct.id, quantity: 1 }] },
    firstShop,
  );
  assert.equal(created.status, 201);
  await draft(secondShop, secondProduct.id);
  const byCustomer = await request<{ items: Order[]; total: number }>(
    `/orders?search=${encodeURIComponent(customerName)}`,
    "GET",
    undefined,
    firstShop,
  );
  assert.equal(byCustomer.body.total, 1);
  const byReference = await request<{ items: Order[]; total: number }>(
    `/orders?search=${encodeURIComponent(created.body.reference)}`,
    "GET",
    undefined,
    firstShop,
  );
  assert.equal(byReference.body.total, 1);
  const otherShop = await request<{ items: Order[]; total: number }>(
    `/orders?search=${encodeURIComponent(created.body.reference)}`,
    "GET",
    undefined,
    secondShop,
  );
  assert.equal(otherShop.body.total, 0);
});

test("login and registration attempts are limited per email", async () => {
  const email = `limit-${randomUUID()}@example.test`;
  for (let attempt = 0; attempt < 10; attempt++) {
    assert.equal(
      (
        await request("/auth/login", "POST", {
          email,
          password: "wrong-password",
        })
      ).status,
      401,
    );
  }
  const loginBlocked = await request("/auth/login", "POST", {
    email,
    password: "wrong-password",
  });
  assert.equal(loginBlocked.status, 429);
  for (let attempt = 0; attempt < 3; attempt++) {
    assert.equal(
      (
        await request("/auth/register", "POST", {
          email,
          name: "Test",
          shopName: "Shop",
          password: "short",
          currency: "PKR",
        })
      ).status,
      400,
    );
  }
  assert.equal(
    (
      await request("/auth/register", "POST", {
        email,
        name: "Test",
        shopName: "Shop",
        password: "short",
        currency: "PKR",
      })
    ).status,
    429,
  );
});

test("shops can use supported currencies beyond the original defaults", async () => {
  for (const currency of ["JPY", "KWD"]) {
    const registered = await request("/auth/register", "POST", {
      name: "Owner",
      shopName: `${currency} Shop`,
      email: `currency-${randomUUID()}@example.test`,
      password: "safe-password-123",
      currency,
    });
    assert.equal(registered.status, 201);
    const me = await request<{ currency: string }>(
      "/me",
      "GET",
      undefined,
      registered.cookie,
    );
    assert.equal(me.body.currency, currency);
  }
  const unsupported = await request("/auth/register", "POST", {
    name: "Owner",
    shopName: "Invalid Shop",
    email: `currency-${randomUUID()}@example.test`,
    password: "safe-password-123",
    currency: "ZZZ",
  });
  assert.equal(unsupported.status, 400);
});
