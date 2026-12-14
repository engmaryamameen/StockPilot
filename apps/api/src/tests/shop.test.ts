import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import sharp from "sharp";

config({ path: fileURLToPath(new URL("../../../../.env", import.meta.url)) });
const port = 6200 + Math.floor(Math.random() * 900);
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
let errors = "";
server.stderr.on("data", (chunk) => {
  errors += chunk.toString();
});
after(() => server.kill());
before(async () => {
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      if ((await fetch(`${base}/health`)).ok) return;
    } catch {
      /* Starting. */
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(errors);
});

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
    email: `shop-${randomUUID()}@example.test`,
    password: "safe-password-123",
    currency: "PKR",
  });
  assert.equal(result.status, 201);
  return result.cookie;
}

test("only the owner can update shop details without changing another shop", async () => {
  const firstOwner = await owner();
  const secondOwner = await owner();
  const initial = await request<{
    name: string;
    currency: string;
    contactEmail: string;
  }>("/shop", "GET", undefined, firstOwner);
  assert.equal(initial.status, 200);
  assert.equal(initial.body.name, "Test Shop");
  assert.equal(initial.body.currency, "PKR");
  assert.equal(initial.body.contactEmail, "");

  const details = {
    name: "  Updated Shop  ",
    contactEmail: "hello@example.test",
    phone: "+92 300 1234567",
    address: "Market Road, Lahore",
  };
  const updated = await request<typeof details & { currency: string }>(
    "/shop",
    "PATCH",
    details,
    firstOwner,
  );
  assert.equal(updated.status, 200);
  assert.equal(updated.body.name, "Updated Shop");
  assert.equal(updated.body.phone, details.phone);
  assert.equal(updated.body.address, details.address);
  assert.equal(updated.body.currency, "PKR");
  assert.equal(
    (await request<{ shopName: string }>("/me", "GET", undefined, firstOwner))
      .body.shopName,
    "Updated Shop",
  );
  assert.equal(
    (await request<{ name: string }>("/shop", "GET", undefined, secondOwner))
      .body.name,
    "Test Shop",
  );
  assert.equal(
    (await request("/shop", "PATCH", { ...details, name: " " }, firstOwner))
      .status,
    400,
  );
  assert.equal(
    (
      await request(
        "/shop",
        "PATCH",
        { ...details, contactEmail: "bad" },
        firstOwner,
      )
    ).status,
    400,
  );

  const invitation = await request<{ inviteUrl: string }>(
    "/invitations",
    "POST",
    {
      email: `shop-staff-${randomUUID()}@example.test`,
      permissions: ["products.view"],
    },
    firstOwner,
  );
  assert.equal(invitation.status, 201);
  const token = new URL(invitation.body.inviteUrl).searchParams.get("invite");
  const staff = await request("/invitations/accept", "POST", {
    token,
    name: "Staff",
    password: "safe-password-123",
  });
  assert.equal(staff.status, 201);
  const portrait = await sharp({
    create: { width: 8, height: 8, channels: 3, background: "#176d58" },
  })
    .png()
    .toBuffer();
  const uploaded = await fetch(`${base}/profile/avatar`, {
    method: "PUT",
    headers: { "Content-Type": "image/png", Cookie: staff.cookie },
    body: portrait,
  });
  assert.equal(uploaded.status, 200);
  const members = await request<
    { id: string; name: string; avatarVersion: number | null }[]
  >("/staff", "GET", undefined, firstOwner);
  const staffMember = members.body.find((member) => member.name === "Staff");
  assert.ok(staffMember?.avatarVersion);
  const photoPath = `/staff/${staffMember.id}/avatar`;
  const visiblePhoto = await fetch(base + photoPath, {
    headers: { Cookie: firstOwner },
  });
  assert.equal(visiblePhoto.status, 200);
  assert.equal(visiblePhoto.headers.get("content-type"), "image/webp");
  assert.equal(
    (await fetch(base + photoPath, { headers: { Cookie: secondOwner } }))
      .status,
    404,
  );
  assert.equal(
    (await fetch(base + photoPath, { headers: { Cookie: staff.cookie } }))
      .status,
    403,
  );
  assert.equal(
    (await request("/shop", "GET", undefined, staff.cookie)).status,
    403,
  );
  assert.equal(
    (await request("/shop", "PATCH", details, staff.cookie)).status,
    403,
  );
  assert.equal((await request("/shop", "GET")).status, 401);
});
