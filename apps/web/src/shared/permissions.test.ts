import assert from "node:assert/strict";
import { test } from "node:test";
import type { Me } from "../api/types";
import { can, canOpenTab, withDependencies } from "./permissions";

const staff: Me = {
  id: "staff-1",
  shopId: "shop-1",
  role: "staff",
  name: "Staff",
  shopName: "Shop",
  currency: "USD",
  permissions: ["products.view", "orders.view"],
};

test("staff navigation and actions follow grants while profile remains available", () => {
  assert.equal(canOpenTab(staff, "overview"), false);
  assert.equal(canOpenTab(staff, "products"), true);
  assert.equal(canOpenTab(staff, "team"), false);
  assert.equal(canOpenTab(staff, "profile"), true);
  assert.equal(can(staff, "orders.manage"), false);
  assert.equal(
    can({ ...staff, role: "owner", permissions: [] }, "orders.manage"),
    true,
  );
});

test("granting write access includes the view access needed by its forms", () => {
  assert.deepEqual(withDependencies(["orders.manage"]), [
    "products.view",
    "orders.view",
    "orders.manage",
  ]);
  assert.deepEqual(withDependencies(["stock.manage"]), [
    "products.view",
    "stock.view",
    "stock.manage",
  ]);
});
