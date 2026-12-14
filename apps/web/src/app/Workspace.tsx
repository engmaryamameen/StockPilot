import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "../shared/ToastProvider";
import { api, send, request, ApiError } from "../api/client";
import type {
  Me,
  Movement,
  Order,
  Product,
  StaffMember,
  Tab,
} from "../api/types";
import { can, canOpenTab, type Permission } from "../shared/permissions";
import { StockPage } from "../features/inventory/StockPage";
import { OrdersPage, type OrderSortField } from "../features/orders/OrdersPage";
import { OverviewPage } from "../features/overview/OverviewPage";
import {
  ProductsPage,
  type ProductSortField,
} from "../features/products/ProductsPage";
import { nextSort, type SortState } from "../shared/SortableHeader";
import { TeamPage } from "../features/team/TeamPage";
import { ProfilePage } from "../features/profile/ProfilePage";
import { ActionDialogs, type DialogKind } from "./ActionDialogs";
import { useWorkspaceData } from "./useWorkspaceData";
import { WorkspaceShell } from "./WorkspaceShell";
import { errorMessage } from "../shared/error";
import { PageLoading } from "../shared/PageLoading";
import { dateKey } from "../shared/CalendarMonth";

const today = () => dateKey(new Date());
const thirtyDaysAgo = () => {
  const date = new Date();
  date.setDate(date.getDate() - 29);
  return dateKey(date);
};

export function Workspace({
  me,
  onSessionExpired,
  onLogout,
  onProfileUpdated,
  onAccountDeactivated,
}: {
  me: Me;
  onSessionExpired: () => void;
  onLogout: () => Promise<void>;
  onProfileUpdated: () => void;
  onAccountDeactivated: () => void;
}) {
  const [tab, setTab] = useState<Tab>(
    () =>
      (["overview", "products", "stock", "orders", "profile"] as Tab[]).find(
        (item) => canOpenTab(me, item),
      ) ?? "profile",
  );
  const [error, setError] = useState("");
  const notify = useToast();
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [selected, setSelected] = useState<Product | null>(null);
  const [history, setHistory] = useState<Movement[] | null>(null);
  const [search, setSearch] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const previousTab = useRef(tab);
  const [productPage, setProductPage] = useState(1);
  const [orderPage, setOrderPage] = useState(1);
  const [productSort, setProductSort] = useState<SortState<ProductSortField>>({
    field: "name",
    direction: "asc",
  });
  const [orderSort, setOrderSort] = useState<SortState<OrderSortField>>({
    field: "date",
    direction: "desc",
  });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);
  const orderActionRef = useRef(false);
  const [from, setFrom] = useState(thirtyDaysAgo);
  const [to, setTo] = useState(today);
  const handleError = useCallback(
    (cause: unknown) => {
      if (cause instanceof ApiError && cause.status === 401) onSessionExpired();
      else if (cause instanceof ApiError && cause.status === 403) {
        void onProfileUpdated();
        setError("Your shop access has changed. The page is updating.");
      } else setError(errorMessage(cause));
    },
    [onSessionExpired, onProfileUpdated],
  );
  const {
    products,
    orders,
    productOptions,
    dashboard,
    stockMovements,
    staff,
    invitations,
    loading,
    productsPending,
    ordersPending,
    refresh,
    updateOrderStatus,
  } = useWorkspaceData(
    me,
    from,
    to,
    productPage,
    orderPage,
    search,
    orderSearch,
    productSort,
    orderSort,
    handleError,
  );

  useEffect(() => {
    if (!canOpenTab(me, tab))
      setTab(
        (["overview", "products", "stock", "orders", "profile"] as Tab[]).find(
          (item) => canOpenTab(me, item),
        ) ?? "profile",
      );
  }, [me, tab]);

  useEffect(() => {
    const departed = previousTab.current;
    if (departed !== tab) {
      if (departed === "products" && search) {
        setSearch("");
        setProductPage(1);
      }
      if (departed === "orders" && orderSearch) {
        setOrderSearch("");
        setOrderPage(1);
      }
      previousTab.current = tab;
    }
  }, [tab, search, orderSearch]);

  useEffect(() => {
    if (me && error && !dialog && !history) {
      notify(error, "error");
      setError("");
    }
  }, [me, error, dialog, history, notify]);

  async function run(
    action: () => Promise<unknown>,
    successMessage: string | ((result: unknown) => string),
    onSuccess?: (result: unknown) => void,
  ) {
    setError("");
    try {
      const result = await action();
      onSuccess?.(result);
      notify(
        typeof successMessage === "string"
          ? successMessage
          : successMessage(result),
      );
      setDialog(null);
      setSelected(null);
      setHistory(null);
      await refresh(true).catch((cause) => {
        if (cause instanceof ApiError && cause.status === 401) {
          onSessionExpired();
          return;
        }
        notify(
          "Your change was saved, but the view could not refresh. Reload to see the latest data.",
          "error",
        );
      });
    } catch (cause) {
      handleError(cause);
    }
  }

  async function runOrderAction(order: Order, action: "complete" | "cancel") {
    if (orderActionRef.current) return;
    orderActionRef.current = true;
    setPendingOrderId(order.id);
    try {
      await run(
        () =>
          api<Pick<Order, "id" | "status">>(`/orders/${order.id}/${action}`, {
            method: "POST",
          }),
        `Order ${order.reference} ${action === "complete" ? "completed" : "cancelled"}.`,
        (result) => {
          const updated = result as Pick<Order, "id" | "status">;
          updateOrderStatus(updated.id, updated.status);
        },
      );
    } finally {
      orderActionRef.current = false;
      setPendingOrderId(null);
    }
  }

  async function showHistory(product: Product) {
    setSelected(product);
    setHistory(null);
    setError("");
    try {
      setHistory(await api<Movement[]>(`/products/${product.id}/history`));
    } catch (cause) {
      handleError(cause);
    }
  }

  async function logout() {
    try {
      await onLogout();
    } catch (cause) {
      handleError(cause);
    }
  }

  function openProduct(product: Product | null) {
    setSelected(product);
    setHistory(null);
    setDialog("product");
  }

  const exportFile = async (kind: "products" | "orders") => {
    try {
      const response = await request(`/export/${kind}.csv`);
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `${kind}.csv`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify(`Your ${kind} CSV is ready. Check your downloads.`);
    } catch (cause) {
      handleError(cause);
    }
  };

  return (
    <>
      <WorkspaceShell
        me={me}
        activeTab={tab}
        lowStockCount={dashboard?.summary.low_stock_count ?? 0}
        mobileNavOpen={mobileNavOpen}
        onMobileNavChange={setMobileNavOpen}
        onNavigate={(next) => {
          if (canOpenTab(me, next)) setTab(next);
          setError("");
        }}
        onLogout={logout}
        onProductSearch={(query) => {
          setSearch(query);
          setProductPage(1);
          if (canOpenTab(me, "products")) setTab("products");
        }}
        onOrderSearch={(query) => {
          setOrderSearch(query);
          setOrderPage(1);
          if (canOpenTab(me, "orders")) setTab("orders");
        }}
        staff={staff}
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
            onNavigate={(next) => {
              if (canOpenTab(me, next)) setTab(next);
            }}
            onNewOrder={
              can(me, "orders.manage") ? () => setDialog("order") : undefined
            }
          />
        )}
        {!loading && tab === "products" && (
          <ProductsPage
            me={me}
            products={products.items}
            pagination={products}
            search={search}
            pending={productsPending}
            sort={productSort}
            onSort={(field) => {
              setProductSort((current) => nextSort(current, field));
              setProductPage(1);
            }}
            onClearSearch={() => {
              setSearch("");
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
            movements={dashboard?.recentMovements ?? stockMovements}
            onRecord={
              can(me, "stock.manage") ? () => setDialog("stock") : undefined
            }
          />
        )}
        {!loading && tab === "orders" && (
          <OrdersPage
            me={me}
            orders={orders.items}
            pagination={orders}
            search={orderSearch}
            pending={ordersPending}
            sort={orderSort}
            onSort={(field) => {
              setOrderSort((current) => nextSort(current, field));
              setOrderPage(1);
            }}
            onClearSearch={() => {
              setOrderSearch("");
              setOrderPage(1);
            }}
            onPageChange={setOrderPage}
            onExport={() => exportFile("orders")}
            onNewOrder={() => setDialog("order")}
            pendingOrderId={pendingOrderId}
            onComplete={(order) => void runOrderAction(order, "complete")}
            onCancel={(order) => void runOrderAction(order, "cancel")}
          />
        )}
        {!loading && tab === "team" && me.role === "owner" && (
          <TeamPage
            staff={staff}
            invitations={invitations}
            onInvite={() => setDialog("invite")}
            onToggle={(member) =>
              run(
                () =>
                  send(
                    `/staff/${member.id}`,
                    { active: !member.active },
                    "PATCH",
                  ),
                member.active
                  ? `${member.name} can no longer access this shop.`
                  : `${member.name} can access this shop again.`,
              )
            }
            onPermissions={async (
              member: StaffMember,
              permissions: Permission[],
            ) => {
              try {
                await send(`/staff/${member.id}`, { permissions }, "PATCH");
                await refresh(true);
                notify(`${member.name}’s permissions were saved.`);
                return true;
              } catch (cause) {
                handleError(cause);
                return false;
              }
            }}
          />
        )}
        {tab === "profile" && (
          <ProfilePage
            me={me}
            onUpdated={onProfileUpdated}
            onDeactivated={onAccountDeactivated}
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
