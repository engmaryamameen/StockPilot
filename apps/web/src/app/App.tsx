import { useEffect, useState } from "react";
import { useToast } from "../shared/ToastProvider";
import { api, send } from "../api/client";
import type { Me, Movement, Product, Tab } from "../api/types";
import { Auth } from "../features/auth/Auth";
import { StockPage } from "../features/inventory/StockPage";
import { OrdersPage } from "../features/orders/OrdersPage";
import { OverviewPage } from "../features/overview/OverviewPage";
import { ProductsPage } from "../features/products/ProductsPage";
import { TeamPage } from "../features/team/TeamPage";
import { ActionDialogs, type DialogKind } from "./ActionDialogs";
import { useWorkspaceData } from "./useWorkspaceData";
import { WorkspaceShell } from "./WorkspaceShell";
import { errorMessage } from "../shared/error";
import { PageLoading } from "../shared/PageLoading";

const today = () => new Date().toISOString().slice(0, 10);
const thirtyDaysAgo = () =>
  new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);

export function App() {
  const [me, setMe] = useState<Me | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [tab, setTab] = useState<Tab>("overview");
  const [error, setError] = useState("");
  const notify = useToast();
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [selected, setSelected] = useState<Product | null>(null);
  const [history, setHistory] = useState<Movement[] | null>(null);
  const [search, setSearch] = useState("");
  const [productPage, setProductPage] = useState(1);
  const [orderPage, setOrderPage] = useState(1);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [from, setFrom] = useState(thirtyDaysAgo);
  const [to, setTo] = useState(today);
  const {
    products,
    orders,
    productOptions,
    dashboard,
    staff,
    loading,
    refresh,
  } = useWorkspaceData(me, from, to, productPage, orderPage, search, setError);

  useEffect(() => {
    api<Me>("/me")
      .then(setMe)
      .catch(() => {})
      .finally(() => setLoadingSession(false));
  }, []);

  useEffect(() => {
    if (me && error && !dialog && !history) {
      notify(error, "error");
      setError("");
    }
  }, [me, error, dialog, history, notify]);

  async function run(action: () => Promise<unknown>, successMessage: string) {
    setError("");
    try {
      await action();
      notify(successMessage);
      setDialog(null);
      setSelected(null);
      setHistory(null);
      await refresh(true).catch(() => {
        notify(
          "Your change was saved, but the view could not refresh. Reload to see the latest data.",
          "error",
        );
      });
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }

  async function showHistory(product: Product) {
    setSelected(product);
    setHistory(null);
    setError("");
    try {
      setHistory(await api<Movement[]>(`/products/${product.id}/history`));
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }

  async function logout() {
    try {
      await api("/auth/logout", { method: "POST" });
      setMe(null);
      notify("You’re signed out. See you next time.");
      setError("");
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }

  function openProduct(product: Product | null) {
    setSelected(product);
    setHistory(null);
    setDialog("product");
  }

  const exportFile = async (kind: "products" | "orders") => {
    try {
      const response = await fetch(`/api/export/${kind}.csv`);
      if (!response.ok)
        throw new Error("The export could not be prepared. Please try again.");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `${kind}.csv`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify(`Your ${kind} CSV is ready. Check your downloads.`);
    } catch (cause) {
      notify(errorMessage(cause), "error");
    }
  };
  if (loadingSession) return <div className="loading">Loading StockPilot…</div>;
  if (!me)
    return (
      <Auth
        onSuccess={(user, message) => {
          setMe(user);
          notify(message);
        }}
        error={error}
        setError={setError}
      />
    );

  return (
    <>
      <WorkspaceShell
        me={me}
        activeTab={tab}
        lowStockCount={dashboard?.lowStock.length ?? 0}
        mobileNavOpen={mobileNavOpen}
        onMobileNavChange={setMobileNavOpen}
        onNavigate={(next) => {
          setTab(next);
          setError("");
        }}
        onLogout={logout}
      >
        {loading && <PageLoading />}
        {!loading && tab === "overview" && (
          <OverviewPage
            me={me}
            dashboard={dashboard}
            from={from}
            to={to}
            onFromChange={setFrom}
            onToChange={setTo}
            onNavigate={setTab}
            onNewOrder={() => setDialog("order")}
          />
        )}
        {!loading && tab === "products" && (
          <ProductsPage
            me={me}
            products={products.items}
            pagination={products}
            search={search}
            onSearch={(value) => {
              setSearch(value);
              setProductPage(1);
            }}
            onPageChange={setProductPage}
            onExport={() => exportFile("products")}
            onAdd={() => openProduct(null)}
            onEdit={openProduct}
            onHistory={showHistory}
          />
        )}
        {!loading && tab === "stock" && (
          <StockPage
            dashboard={dashboard}
            onRecord={() => setDialog("stock")}
          />
        )}
        {!loading && tab === "orders" && (
          <OrdersPage
            me={me}
            orders={orders.items}
            pagination={orders}
            onPageChange={setOrderPage}
            onExport={() => exportFile("orders")}
            onNewOrder={() => setDialog("order")}
            onComplete={(order) =>
              run(
                () => api(`/orders/${order.id}/complete`, { method: "POST" }),
                `Order ${order.reference} completed`,
              )
            }
            onCancel={(order) =>
              run(
                () => api(`/orders/${order.id}/cancel`, { method: "POST" }),
                `Order ${order.reference} cancelled`,
              )
            }
          />
        )}
        {!loading && tab === "team" && me.role === "owner" && (
          <TeamPage
            staff={staff}
            onInvite={() => setDialog("invite")}
            onToggle={(member) =>
              run(
                () =>
                  send(
                    `/staff/${member.id}`,
                    { active: !member.active },
                    "PATCH",
                  ),
                member.active ? "Access removed" : "Access restored",
              )
            }
          />
        )}
      </WorkspaceShell>
      <ActionDialogs
        kind={dialog}
        selected={selected}
        history={history}
        products={productOptions}
        me={me}
        error={error}
        onClose={() => {
          setDialog(null);
          setError("");
        }}
        onHistoryClose={() => {
          setSelected(null);
          setHistory(null);
        }}
        run={run}
      />
    </>
  );
}
