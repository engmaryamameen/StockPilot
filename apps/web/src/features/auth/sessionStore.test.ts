import assert from "node:assert/strict";
import { test } from "node:test";
import { ApiError } from "../../api/client";
import type { Me } from "../../api/types";
import { createSessionStore } from "./sessionStore";

const user: Me = {
  id: "user-1",
  shopId: "shop-1",
  role: "owner",
  name: "Demo Owner",
  shopName: "Demo shop",
  currency: "USD",
  permissions: [],
};
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

test("startup server failure offers retry instead of showing sign-in", async () => {
  let offline = true;
  const session = createSessionStore(async () => {
    if (offline) throw new ApiError("Unavailable", 503);
    return user;
  });
  await session.refresh();
  assert.equal(session.getSnapshot().status, "unavailable");
  offline = false;
  await session.refresh();
  assert.equal(session.getSnapshot().user, user);
});

test("temporary network failure retains an authenticated session", async () => {
  const session = createSessionStore(async () => {
    throw new TypeError("Failed to fetch");
  });
  session.setUser(user);
  await session.refresh();
  assert.equal(session.getSnapshot().status, "authenticated");
  assert.equal(session.getSnapshot().user, user);
});

test("401 clears an expired session while 403 does not log out a user", async () => {
  let status = 403;
  const session = createSessionStore(async () => {
    throw new ApiError("Denied", status);
  });
  session.setUser(user);
  await session.refresh();
  assert.equal(session.getSnapshot().user, user);
  status = 401;
  await session.refresh();
  assert.equal(session.getSnapshot().status, "anonymous");
});

test("late startup 401 cannot undo a successful login", async () => {
  const pending = deferred<Me>();
  const session = createSessionStore(() => pending.promise);
  const check = session.refresh();
  session.setUser(user);
  pending.reject(new ApiError("Signed out", 401));
  await check;
  assert.equal(session.getSnapshot().user, user);
});

test("late successful check cannot undo logout", async () => {
  const pending = deferred<Me>();
  const session = createSessionStore(() => pending.promise);
  session.setUser(user);
  const check = session.refresh();
  session.setUser(null);
  pending.resolve(user);
  await check;
  assert.equal(session.getSnapshot().status, "anonymous");
});

test("effect cleanup cancels stale requests during hot reload", async () => {
  const pending = deferred<Me>();
  let signal: AbortSignal | undefined;
  const session = createSessionStore((value) => {
    signal = value;
    return pending.promise;
  });
  const check = session.refresh();
  session.cancel();
  assert.equal(signal?.aborted, true);
  pending.resolve(user);
  await check;
  assert.equal(session.getSnapshot().status, "loading");
});

test("old workspace errors do not expire a new user's session", () => {
  const session = createSessionStore();
  session.setUser(user);
  const nextUser = { ...user, id: "user-2" };
  session.setUser(nextUser);
  assert.equal(session.expire(user), false);
  assert.equal(session.getSnapshot().user, nextUser);
});

test("unchanged revalidation preserves workspace identity", async () => {
  const session = createSessionStore(async () => ({ ...user }));
  session.setUser(user);
  await session.refresh();
  assert.equal(session.getSnapshot().user, user);
});

test("background checks leave the sign-in form mounted when signed out", async () => {
  const pending = deferred<Me>();
  const session = createSessionStore(() => pending.promise);
  session.setUser(null);
  const check = session.refresh();
  assert.equal(session.getSnapshot().status, "anonymous");
  pending.reject(new TypeError("Failed to fetch"));
  await check;
  assert.equal(session.getSnapshot().status, "anonymous");
});
