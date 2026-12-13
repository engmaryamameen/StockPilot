import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";

config({ path: fileURLToPath(new URL("../../../../.env", import.meta.url)) });
const port = 4100 + Math.floor(Math.random() * 1000);
const base = `http://127.0.0.1:${port}/api`;
const server = spawn(process.execPath, ["--import", "tsx", "src/server.ts"], {
  cwd: process.cwd(),
  env: { ...process.env, PORT: String(port) },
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
  const result = await request<Product[]>(
    "/products?archived=true",
    "GET",
    undefined,
    cookie,
  );
  return result.body.find((item) => item.id === productId)?.quantity;
}

test("only one simultaneous sale can take the last unit", async () => {
  const cookie = await owner();
  const item = await product(cookie);
  await receive(cookie, item.id, 1);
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
    (await request<Product[]>("/products", "GET", undefined, secondShop)).body,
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
  const invite = await request<{ inviteUrl: string }>(
    "/invitations",
    "POST",
    { email: `staff-${randomUUID()}@example.test` },
    firstShop,
  );
  assert.equal(invite.status, 201);
  const token = new URL(invite.body.inviteUrl).searchParams.get("invite");
  const accepted = await request("/invitations/accept", "POST", {
    token,
    name: "Staff",
    password: "safe-password-123",
  });
  assert.equal(accepted.status, 201);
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
