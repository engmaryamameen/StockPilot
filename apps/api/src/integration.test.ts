import { config } from "dotenv";
import { fileURLToPath } from "node:url";
config({ path: fileURLToPath(new URL("../../../.env", import.meta.url)) });
import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";

const port = 4100 + Math.floor(Math.random() * 1000);
const base = `http://127.0.0.1:${port}/api`;
const server = spawn(process.execPath, ["--import", "tsx", "src/server.ts"], {
  cwd: process.cwd(),
  env: { ...process.env, PORT: String(port) },
  stdio: ["ignore", "pipe", "pipe"],
});
let output = "";
server.stderr.on("data", (chunk) => (output += chunk.toString()));
const wait = async () => {
  for (let i = 0; i < 100; i++) {
    try {
      const r = await fetch(base + "/health");
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("API did not start: " + output);
};
type ResponseData = { status: number; body: any };
const request = async (
  path: string,
  method = "GET",
  body?: unknown,
  cookie = "",
): Promise<ResponseData> => {
  const r = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: r.status, body: await r.json() };
};
const register = async () => {
  const email = `test-${randomUUID()}@example.test`;
  const r = await fetch(base + "/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Owner",
      shopName: "Test Shop",
      email,
      password: "safe-password-123",
      currency: "PKR",
    }),
  });
  assert.equal(r.status, 201);
  const cookie = r.headers.get("set-cookie")?.split(";")[0] || "";
  assert.ok(cookie);
  return { cookie, email };
};
const product = async (cookie: string, sku: string) => {
  const r = await request(
    "/products",
    "POST",
    {
      name: "Cable",
      sku,
      category: "Accessories",
      priceMinor: 1250,
      costMinor: 500,
      reorderThreshold: 1,
    },
    cookie,
  );
  assert.equal(r.status, 201);
  return r.body;
};
test("stock transactions, retries, snapshots, and shop access", async () => {
  await wait();
  try {
    const a = await register();
    const b = await register();
    const p = await product(a.cookie, "SKU-" + randomUUID());
    assert.equal(
      (
        await request(
          "/products",
          "POST",
          {
            name: "Duplicate",
            sku: p.sku,
            category: "",
            priceMinor: 1,
            costMinor: 1,
            reorderThreshold: 0,
          },
          a.cookie,
        )
      ).status,
      409,
    );
    assert.equal(
      (
        await request(
          "/stock",
          "POST",
          {
            productId: p.id,
            kind: "received",
            quantity: 1,
            reason: "Supplier receipt",
          },
          a.cookie,
        )
      ).body.quantity,
      1,
    );
    const makeOrder = async () => {
      const r = await request(
        "/orders",
        "POST",
        { customerName: "Walk-in", items: [{ productId: p.id, quantity: 1 }] },
        a.cookie,
      );
      assert.equal(r.status, 201);
      return r.body.id as string;
    };
    const [id1, id2] = await Promise.all([makeOrder(), makeOrder()]);
    const results = await Promise.all([
      request(`/orders/${id1}/complete`, "POST", undefined, a.cookie),
      request(`/orders/${id2}/complete`, "POST", undefined, a.cookie),
    ]);
    assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
    const winner = results[0].status === 200 ? id1 : id2;
    assert.equal(
      (await request(`/orders/${winner}/complete`, "POST", undefined, a.cookie))
        .status,
      200,
    );
    let list = await request("/products", "GET", undefined, a.cookie);
    assert.equal(list.body.find((x: any) => x.id === p.id).quantity, 0);
    assert.equal(
      (await request(`/orders/${winner}/cancel`, "POST", undefined, a.cookie))
        .status,
      200,
    );
    assert.equal(
      (await request(`/orders/${winner}/cancel`, "POST", undefined, a.cookie))
        .status,
      200,
    );
    list = await request("/products", "GET", undefined, a.cookie);
    assert.equal(list.body.find((x: any) => x.id === p.id).quantity, 1);
    assert.equal(
      (
        await request(
          "/stock",
          "POST",
          { productId: p.id, kind: "sale", quantity: 2, reason: "Too many" },
          a.cookie,
        )
      ).status,
      409,
    );
    assert.equal(
      (
        await request(
          `/products/${p.id}`,
          "PATCH",
          {
            name: "Cable v2",
            sku: p.sku,
            category: "Accessories",
            priceMinor: 9999,
            costMinor: 500,
            reorderThreshold: 1,
          },
          a.cookie,
        )
      ).status,
      200,
    );
    const order = await request(
      `/orders/${winner}`,
      "GET",
      undefined,
      a.cookie,
    );
    assert.equal(order.body.items[0].unit_price_minor, 1250);
    assert.equal(order.body.items[0].product_name, "Cable");
    assert.equal(
      (await request("/products", "GET", undefined, b.cookie)).body.length,
      0,
    );
    assert.equal(
      (await request(`/orders/${winner}`, "GET", undefined, b.cookie)).status,
      404,
    );
    assert.equal(
      (
        await request(
          "/stock",
          "POST",
          {
            productId: p.id,
            kind: "received",
            quantity: 1,
            reason: "Wrong shop",
          },
          b.cookie,
        )
      ).status,
      404,
    );
    const invite = await request(
      "/invitations",
      "POST",
      { email: `staff-${randomUUID()}@example.test` },
      a.cookie,
    );
    assert.equal(invite.status, 201);
    const token = new URL(invite.body.inviteUrl).searchParams.get("invite");
    const accepted = await fetch(base + "/invitations/accept", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token,
        name: "Staff",
        password: "safe-password-123",
      }),
    });
    assert.equal(accepted.status, 201);
    const staffCookie = accepted.headers.get("set-cookie")?.split(";")[0] || "";
    assert.equal(
      (await request("/staff", "GET", undefined, staffCookie)).status,
      403,
    );
    const staff = await request("/staff", "GET", undefined, a.cookie);
    const staffId = staff.body.find((x: any) => x.role === "staff").id;
    assert.equal(
      (await request(`/staff/${staffId}`, "PATCH", { active: false }, a.cookie))
        .status,
      200,
    );
    assert.equal(
      (await request("/me", "GET", undefined, staffCookie)).status,
      401,
    );
  } finally {
    server.kill();
  }
});
