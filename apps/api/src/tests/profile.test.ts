import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import sharp from "sharp";

config({ path: fileURLToPath(new URL("../../../../.env", import.meta.url)) });
const port = 5200 + Math.floor(Math.random() * 900);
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

async function call(path: string, method = "GET", body?: unknown, cookie = "") {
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
    body: (await response.json()) as Record<string, any>,
    cookie: response.headers.get("set-cookie")?.split(";")[0] || "",
  };
}

test("profile changes verify email, revoke old sessions and deactivate the account", async () => {
  const email = `profile-${randomUUID()}@example.test`;
  const registered = await call("/auth/register", "POST", {
    name: "Owner",
    shopName: "Profile Shop",
    email,
    password: "initial-password-123",
    currency: "PKR",
  });
  assert.equal(registered.status, 201);
  let cookie = registered.cookie;
  assert.equal(
    (await call("/profile", "GET", undefined, cookie)).body.email,
    email,
  );

  const name = await call(
    "/profile",
    "PATCH",
    { name: "Updated Owner" },
    cookie,
  );
  assert.equal(name.body.name, "Updated Owner");
  assert.equal(
    (await call("/me", "GET", undefined, cookie)).body.name,
    "Updated Owner",
  );

  const malformed = await fetch(base + "/profile/avatar", {
    method: "PUT",
    headers: { "Content-Type": "image/png", Cookie: cookie },
    body: Buffer.from("not-a-png"),
  });
  assert.equal(malformed.status, 400);
  const png = await sharp({
    create: { width: 8, height: 8, channels: 3, background: "#176d58" },
  })
    .png()
    .toBuffer();
  const uploaded = await fetch(base + "/profile/avatar", {
    method: "PUT",
    headers: { "Content-Type": "image/png", Cookie: cookie },
    body: png,
  });
  assert.equal(uploaded.status, 200);
  assert.ok(
    ((await uploaded.json()) as { avatarVersion: number }).avatarVersion,
  );
  const avatar = await fetch(base + "/profile/avatar", {
    headers: { Cookie: cookie },
  });
  assert.equal(avatar.headers.get("content-type"), "image/webp");
  assert.equal(
    (await call("/profile/avatar", "DELETE", undefined, cookie)).body
      .avatarVersion,
    null,
  );

  const passwordCode = await call(
    "/profile/verification",
    "POST",
    { purpose: "password" },
    cookie,
  );
  assert.equal(passwordCode.status, 200);
  assert.match(passwordCode.body.developmentCode, /^\d{6}$/);
  assert.equal(
    (
      await call(
        "/profile/verification",
        "POST",
        { purpose: "password" },
        cookie,
      )
    ).status,
    429,
  );
  assert.equal(
    (
      await call(
        "/profile/password",
        "POST",
        { code: "999999", password: "new-password-123" },
        cookie,
      )
    ).status,
    400,
  );
  const changed = await call(
    "/profile/password",
    "POST",
    { code: passwordCode.body.developmentCode, password: "new-password-123" },
    cookie,
  );
  assert.equal(changed.status, 200);
  assert.equal((await call("/me", "GET", undefined, cookie)).status, 401);
  cookie = changed.cookie;
  assert.equal((await call("/me", "GET", undefined, cookie)).status, 200);
  assert.equal(
    (
      await call(
        "/profile/password",
        "POST",
        {
          code: passwordCode.body.developmentCode,
          password: "another-password",
        },
        cookie,
      )
    ).status,
    400,
  );

  const newEmail = `changed-${randomUUID()}@example.test`;
  assert.equal(
    (
      await call(
        "/profile/verification",
        "POST",
        { purpose: "email", email: newEmail, currentPassword: "wrong" },
        cookie,
      )
    ).status,
    401,
  );
  const emailCode = await call(
    "/profile/verification",
    "POST",
    { purpose: "email", email: newEmail, currentPassword: "new-password-123" },
    cookie,
  );
  assert.equal(emailCode.status, 200);
  assert.equal(
    (
      await call(
        "/profile/email",
        "POST",
        { code: emailCode.body.developmentCode },
        cookie,
      )
    ).body.email,
    newEmail,
  );
  assert.equal(
    (await call("/auth/login", "POST", { email, password: "new-password-123" }))
      .status,
    401,
  );

  assert.equal(
    (await call("/profile/deactivate", "POST", { password: "wrong" }, cookie))
      .status,
    401,
  );
  assert.equal(
    (
      await call(
        "/profile/deactivate",
        "POST",
        { password: "new-password-123" },
        cookie,
      )
    ).status,
    200,
  );
  assert.equal((await call("/me", "GET", undefined, cookie)).status, 401);
  assert.equal(
    (
      await call("/auth/login", "POST", {
        email: newEmail,
        password: "new-password-123",
      })
    ).status,
    401,
  );
});
