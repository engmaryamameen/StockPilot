import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  BarChart3,
  Boxes,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  Download,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  Search,
  ShoppingBag,
  TrendingUp,
  TriangleAlert,
  Users,
  X,
} from "lucide-react";
import type { Me, Product, Order, Movement, Dashboard, Tab } from "./lib";
import { api, send, fmt, date } from "./lib";
import { Stat, Empty, Status, MovementRow, Modal } from "./components";
import { ProductForm, StockForm, OrderForm, InviteForm } from "./forms";
import { Auth } from "./auth";
import "./style.css";

function App() {
  const [me, setMe] = useState<Me | null>(null),
    [loading, setLoading] = useState(true),
    [tab, setTab] = useState<Tab>("overview"),
    [products, setProducts] = useState<Product[]>([]),
    [orders, setOrders] = useState<Order[]>([]),
    [dashboard, setDashboard] = useState<Dashboard | null>(null),
    [staff, setStaff] = useState<
      {
        id: string;
        name: string;
        email: string;
        role: string;
        active: boolean;
      }[]
    >([]),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [modal, setModal] = useState<
      "product" | "stock" | "order" | "invite" | null
    >(null),
    [selected, setSelected] = useState<Product | null>(null),
    [history, setHistory] = useState<Movement[] | null>(null),
    [search, setSearch] = useState(""),
    [mobileNav, setMobileNav] = useState(false),
    [from, setFrom] = useState(
      new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10),
    ),
    [to, setTo] = useState(new Date().toISOString().slice(0, 10));
  const refresh = async () => {
    try {
      const [p, o, d] = await Promise.all([
        api<Product[]>("/products"),
        api<Order[]>("/orders"),
        api<Dashboard>(`/dashboard?from=${from}&to=${to}`),
      ]);
      setProducts(p);
      setOrders(o);
      setDashboard(d);
      if (me?.role === "owner") setStaff(await api("/staff"));
    } catch (e) {
      setError((e as Error).message);
    }
  };
  useEffect(() => {
    api<Me>("/me")
      .then(setMe)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    if (me) refresh();
  }, [me, from, to]);
  const run = async (fn: () => Promise<unknown>, message: string) => {
    setError("");
    try {
      await fn();
      setNotice(message);
      setModal(null);
      setSelected(null);
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const showHistory = async (p: Product) => {
    setSelected(p);
    setHistory(null);
    setError("");
    try {
      setHistory(await api<Movement[]>(`/products/${p.id}/history`));
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const exportFile = (kind: "products" | "orders") => {
    window.location.href = `/api/export/${kind}.csv`;
  };
  if (loading) return <div className="loading">Loading StockPilot…</div>;
  if (!me) return <Auth onSuccess={setMe} error={error} setError={setError} />;
  const nav: [Tab, React.ReactNode, string][] = [
    ["overview", <LayoutDashboard size={19} />, "Overview"],
    ["products", <Package size={19} />, "Products"],
    ["stock", <Boxes size={19} />, "Stock history"],
    ["orders", <ShoppingBag size={19} />, "Orders"],
    ...(me.role === "owner"
      ? [
          ["team", <Users size={19} />, "Team"] as [
            Tab,
            React.ReactNode,
            string,
          ],
        ]
      : []),
  ];
  const filtered = products.filter((p) =>
    (p.name + " " + p.sku + " " + p.category)
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  return (
    <div className="shell">
      <aside className={"sidebar " + (mobileNav ? "open" : "")}>
        <div className="brand">
          <div className="brand-icon">
            <Boxes size={23} />
          </div>
          <span>
            Stock<span className="brand-accent">Pilot</span>
          </span>
          <button
            className="icon mobile-only"
            onClick={() => setMobileNav(false)}
          >
            <X size={20} />
          </button>
        </div>
        <div className="shop-switch">
          <span className="shop-avatar">{me.shopName[0].toUpperCase()}</span>
          <div>
            <strong>{me.shopName}</strong>
            <small>
              {me.role === "owner" ? "Owner workspace" : "Staff workspace"}
            </small>
          </div>
          <ChevronDown size={16} />
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav>
          {nav.map(([key, icon, label]) => (
            <button
              className={"nav-item " + (tab === key ? "active" : "")}
              key={key}
              onClick={() => {
                setTab(key);
                setMobileNav(false);
                setError("");
              }}
            >
              {icon}
              <span>{label}</span>
              {key === "overview" && dashboard?.lowStock.length ? (
                <i>{dashboard.lowStock.length}</i>
              ) : null}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help">
            <CircleHelp size={19} />
            <div>
              <strong>Need a hand?</strong>
              <small>Check the setup guide</small>
            </div>
          </div>
          <button
            className="profile"
            onClick={() =>
              run(
                () =>
                  api("/auth/logout", { method: "POST" }).then(() => {
                    setMe(null);
                    return null;
                  }),
                "Signed out",
              )
            }
          >
            <span className="profile-avatar">{me.name[0].toUpperCase()}</span>
            <span>
              <strong>{me.name}</strong>
              <small>{me.role}</small>
            </span>
            <LogOut size={17} />
          </button>
        </div>
      </aside>
      {mobileNav && (
        <div
          className="overlay mobile-only"
          onClick={() => setMobileNav(false)}
        />
      )}
      <main className="main">
        <header className="topbar">
          <button
            className="icon mobile-only"
            onClick={() => setMobileNav(true)}
          >
            <Menu />
          </button>
          <div className="breadcrumb">
            Workspace <span>/</span>{" "}
            <strong>{nav.find((n) => n[0] === tab)?.[2]}</strong>
          </div>
          <div className="top-actions">
            <span className="today">
              {new Date().toLocaleDateString(undefined, {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}
            </span>
            <span className="top-avatar">{me.name[0].toUpperCase()}</span>
          </div>
        </header>
        <div className="content">
          {error && (
            <div className="alert error">
              {error}
              <button onClick={() => setError("")}>
                <X size={16} />
              </button>
            </div>
          )}
          {notice && (
            <div className="alert success">
              {notice}
              <button onClick={() => setNotice("")}>
                <X size={16} />
              </button>
            </div>
          )}
          {tab === "overview" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">YOUR STORE AT A GLANCE</div>
                  <h1>
                    Good{" "}
                    {new Date().getHours() < 12
                      ? "morning"
                      : new Date().getHours() < 17
                        ? "afternoon"
                        : "evening"}
                    , {me.name.split(" ")[0]} <span className="wave">✳</span>
                  </h1>
                  <p>Here’s what’s happening in your shop today.</p>
                </div>
                <button className="primary" onClick={() => setModal("order")}>
                  <Plus size={18} /> New order
                </button>
              </div>
              <div className="range">
                <span>Showing</span>
                <input
                  aria-label="Start date"
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                />
                <span>to</span>
                <input
                  aria-label="End date"
                  type="date"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                />
              </div>
              <div className="stat-grid">
                <Stat
                  icon={<TrendingUp />}
                  label="Sales"
                  value={fmt(dashboard?.summary.sales_minor || 0, me.currency)}
                  note="Completed orders in range"
                  color="mint"
                />
                <Stat
                  icon={<ShoppingBag />}
                  label="Orders completed"
                  value={dashboard?.summary.completed_orders || 0}
                  note="In selected date range"
                  color="blue"
                />
                <Stat
                  icon={<TriangleAlert />}
                  label="Low stock items"
                  value={dashboard?.lowStock.length || 0}
                  note="At or below reorder level"
                  color="amber"
                />
                <Stat
                  icon={<BarChart3 />}
                  label="Net stock change"
                  value={dashboard?.summary.stock_change || 0}
                  note="Units in selected range"
                  color="purple"
                />
              </div>
              <div className="section-grid">
                <section className="card">
                  <div className="card-head">
                    <div>
                      <h2>Low stock alerts</h2>
                      <p>Products that need your attention</p>
                    </div>
                    <button
                      className="text-button"
                      onClick={() => setTab("products")}
                    >
                      View all <ArrowRight size={16} />
                    </button>
                  </div>
                  {dashboard?.lowStock.length ? (
                    <div className="list">
                      {dashboard.lowStock.slice(0, 5).map((p) => (
                        <div className="list-row" key={p.id}>
                          <span className="product-icon">
                            <Package size={18} />
                          </span>
                          <div className="row-main">
                            <strong>{p.name}</strong>
                            <small>SKU {p.sku}</small>
                          </div>
                          <span className="low-pill">{p.quantity} left</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <Empty
                      icon={<Boxes />}
                      title="Your shelves look good"
                      text="Low stock products will appear here."
                    />
                  )}
                </section>
                <section className="card">
                  <div className="card-head">
                    <div>
                      <h2>Recent orders</h2>
                      <p>Your latest customer orders</p>
                    </div>
                    <button
                      className="text-button"
                      onClick={() => setTab("orders")}
                    >
                      View all <ArrowRight size={16} />
                    </button>
                  </div>
                  {dashboard?.recentOrders.length ? (
                    <div className="list">
                      {dashboard.recentOrders.map((o) => (
                        <div className="list-row" key={o.id}>
                          <span className="product-icon blue">
                            <ClipboardList size={18} />
                          </span>
                          <div className="row-main">
                            <strong>{o.reference}</strong>
                            <small>{date(o.created_at)}</small>
                          </div>
                          <Status status={o.status} />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <Empty
                      icon={<ShoppingBag />}
                      title="No orders yet"
                      text="Create your first order to see it here."
                    />
                  )}
                </section>
              </div>
              <section className="card wide">
                <div className="card-head">
                  <div>
                    <h2>Recent stock activity</h2>
                    <p>A clear trail of what changed and why</p>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => setTab("stock")}
                  >
                    View history <ArrowRight size={16} />
                  </button>
                </div>
                {dashboard?.recentMovements.length ? (
                  <div className="list">
                    {dashboard.recentMovements.map((m) => (
                      <MovementRow key={m.id} m={m} />
                    ))}
                  </div>
                ) : (
                  <Empty
                    icon={<History />}
                    title="No stock changes yet"
                    text="Receive stock to start your inventory history."
                  />
                )}
              </section>
            </>
          )}
          {tab === "products" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">INVENTORY CATALOG</div>
                  <h1>Products</h1>
                  <p>Keep your products and reorder levels up to date.</p>
                </div>
                <div className="heading-actions">
                  {me.role === "owner" && (
                    <button
                      className="secondary"
                      onClick={() => exportFile("products")}
                    >
                      <Download size={17} /> Export CSV
                    </button>
                  )}
                  <button
                    className="primary"
                    onClick={() => {
                      setSelected(null);
                      setModal("product");
                    }}
                  >
                    <Plus size={18} /> Add product
                  </button>
                </div>
              </div>
              <div className="card table-card">
                <div className="toolbar">
                  <div className="search">
                    <Search size={18} />
                    <input
                      placeholder="Search by name, SKU, or category"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                  <span className="count">{filtered.length} products</span>
                </div>
                {filtered.length ? (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>PRODUCT</th>
                          <th>SKU</th>
                          <th>CATEGORY</th>
                          <th>PRICE</th>
                          <th>IN STOCK</th>
                          <th>STATUS</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.map((p) => (
                          <tr key={p.id}>
                            <td>
                              <div className="table-product">
                                <span className="product-icon">
                                  <Package size={17} />
                                </span>
                                <strong>{p.name}</strong>
                              </div>
                            </td>
                            <td>{p.sku}</td>
                            <td>{p.category || "—"}</td>
                            <td>{fmt(p.price_minor, me.currency)}</td>
                            <td>
                              <strong>{p.quantity}</strong>
                            </td>
                            <td>
                              {p.quantity <= p.reorder_threshold ? (
                                <span className="low-pill">Low stock</span>
                              ) : (
                                <span className="good-pill">In stock</span>
                              )}
                            </td>
                            <td>
                              <div className="row-actions">
                                <button onClick={() => showHistory(p)}>
                                  History
                                </button>
                                <button
                                  onClick={() => {
                                    setSelected(p);
                                    setModal("product");
                                  }}
                                >
                                  Edit
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <Empty
                    icon={<Package />}
                    title={search ? "No products match" : "No products yet"}
                    text={
                      search
                        ? "Try a different search."
                        : "Add a product to start tracking stock."
                    }
                  />
                )}
              </div>
            </>
          )}
          {tab === "stock" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">EVERY CHANGE, ACCOUNTED FOR</div>
                  <h1>Stock history</h1>
                  <p>Receive items and trace every change to your inventory.</p>
                </div>
                <button className="primary" onClick={() => setModal("stock")}>
                  <Plus size={18} /> Record stock
                </button>
              </div>
              <div className="card">
                <div className="card-head">
                  <div>
                    <h2>Latest movements</h2>
                    <p>
                      Select a product on the Products page for its full
                      history.
                    </p>
                  </div>
                </div>
                {dashboard?.recentMovements.length ? (
                  <div className="list">
                    {dashboard.recentMovements.map((m) => (
                      <MovementRow key={m.id} m={m} />
                    ))}
                  </div>
                ) : (
                  <Empty
                    icon={<History />}
                    title="No movements yet"
                    text="Record received stock or a correction to begin."
                  />
                )}
              </div>
            </>
          )}
          {tab === "orders" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">CUSTOMER ORDERS</div>
                  <h1>Orders</h1>
                  <p>
                    Create a draft, then complete it when the sale is ready.
                  </p>
                </div>
                <div className="heading-actions">
                  {me.role === "owner" && (
                    <button
                      className="secondary"
                      onClick={() => exportFile("orders")}
                    >
                      <Download size={17} /> Export CSV
                    </button>
                  )}
                  <button className="primary" onClick={() => setModal("order")}>
                    <Plus size={18} /> New order
                  </button>
                </div>
              </div>
              <div className="card table-card">
                {orders.length ? (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>REFERENCE</th>
                          <th>CUSTOMER</th>
                          <th>DATE</th>
                          <th>TOTAL</th>
                          <th>STATUS</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map((o) => (
                          <tr key={o.id}>
                            <td>
                              <strong>{o.reference}</strong>
                            </td>
                            <td>{o.customer_name || "Walk-in"}</td>
                            <td>{date(o.created_at)}</td>
                            <td>{fmt(o.total_minor, me.currency)}</td>
                            <td>
                              <Status status={o.status} />
                            </td>
                            <td>
                              <div className="row-actions">
                                {o.status === "draft" && (
                                  <button
                                    onClick={() =>
                                      run(
                                        () =>
                                          api(`/orders/${o.id}/complete`, {
                                            method: "POST",
                                          }),
                                        `Order ${o.reference} completed`,
                                      )
                                    }
                                  >
                                    Complete
                                  </button>
                                )}
                                {o.status !== "cancelled" && (
                                  <button
                                    onClick={() =>
                                      run(
                                        () =>
                                          api(`/orders/${o.id}/cancel`, {
                                            method: "POST",
                                          }),
                                        `Order ${o.reference} cancelled`,
                                      )
                                    }
                                  >
                                    Cancel
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <Empty
                    icon={<ShoppingBag />}
                    title="No orders yet"
                    text="Create a draft order to start selling."
                  />
                )}
              </div>
            </>
          )}
          {tab === "team" && me.role === "owner" && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">PEOPLE & ACCESS</div>
                  <h1>Team</h1>
                  <p>Invite staff and manage their shop access.</p>
                </div>
                <button className="primary" onClick={() => setModal("invite")}>
                  <Plus size={18} /> Invite staff
                </button>
              </div>
              <div className="card table-card">
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>NAME</th>
                        <th>EMAIL</th>
                        <th>ROLE</th>
                        <th>ACCESS</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {staff.map((s) => (
                        <tr key={s.id}>
                          <td>
                            <strong>{s.name}</strong>
                          </td>
                          <td>{s.email}</td>
                          <td className="capitalize">{s.role}</td>
                          <td>
                            <span
                              className={
                                s.active ? "good-pill" : "neutral-pill"
                              }
                            >
                              {s.active ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td>
                            {s.role === "staff" && (
                              <button
                                className="link-button"
                                onClick={() =>
                                  run(
                                    () =>
                                      send(
                                        `/staff/${s.id}`,
                                        { active: !s.active },
                                        "PATCH",
                                      ),
                                    s.active
                                      ? "Access removed"
                                      : "Access restored",
                                  )
                                }
                              >
                                {s.active ? "Deactivate" : "Reactivate"}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </main>
      {modal && (
        <Modal
          error={error}
          title={
            {
              product: selected ? "Edit product" : "Add product",
              stock: "Record stock change",
              order: "Create order",
              invite: "Invite staff",
            }[modal]
          }
          onClose={() => {
            setModal(null);
            setError("");
          }}
        >
          {modal === "product" ? (
            <ProductForm
              product={selected}
              onSave={(v) =>
                run(
                  () =>
                    send(
                      selected ? `/products/${selected.id}` : "/products",
                      v,
                      selected ? "PATCH" : "POST",
                    ),
                  selected ? "Product updated" : "Product added",
                )
              }
              onArchive={
                selected
                  ? () =>
                      run(
                        () =>
                          api(`/products/${selected.id}/archive`, {
                            method: "POST",
                          }),
                        "Product archived",
                      )
                  : undefined
              }
            />
          ) : modal === "stock" ? (
            <StockForm
              products={products}
              onSave={(v) =>
                run(() => send("/stock", v), "Stock change recorded")
              }
            />
          ) : modal === "order" ? (
            <OrderForm
              products={products}
              currency={me.currency}
              onSave={(v) =>
                run(() => send("/orders", v), "Draft order created")
              }
            />
          ) : (
            <InviteForm
              onSave={(v) =>
                run(async () => {
                  const r = await send<{ inviteUrl: string }>(
                    "/invitations",
                    v,
                  );
                  await navigator.clipboard.writeText(r.inviteUrl);
                }, "Invite link copied to clipboard")
              }
            />
          )}
        </Modal>
      )}
      {selected && history && (
        <Modal
          title={`${selected.name} · stock history`}
          onClose={() => {
            setSelected(null);
            setHistory(null);
          }}
        >
          <div className="history-summary">
            <strong>{selected.quantity}</strong>
            <span>units currently in stock</span>
          </div>
          {history.length ? (
            history.map((m) => (
              <MovementRow
                key={m.id}
                m={{ ...m, product_name: selected.name }}
              />
            ))
          ) : (
            <Empty
              icon={<History />}
              title="No changes yet"
              text="This product has no stock movements."
            />
          )}
        </Modal>
      )}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
