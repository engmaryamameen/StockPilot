import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api/client";
import type {
  Dashboard,
  Me,
  Order,
  Movement,
  PendingInvitation,
  Page,
  Product,
  StaffMember,
} from "../api/types";
import { can } from "../shared/permissions";
import type { SortState } from "../shared/SortableHeader";
import type { ProductSortField } from "../features/products/ProductsPage";
import type { OrderSortField } from "../features/orders/OrdersPage";

const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

type Snapshot = {
  shopId: string;
  role: Me["role"];
  permissions: string;
  avatarVersion: number | null | undefined;
  from: string;
  to: string;
  timeZone: string;
  productPage: number;
  orderPage: number;
  productSearch: string;
  orderSearch: string;
  productSort: SortState<ProductSortField>;
  orderSort: SortState<OrderSortField>;
  products: Page<Product>;
  orders: Page<Order>;
  productOptions: Product[];
  dashboard: Dashboard | null;
  stockMovements: Movement[];
  staff: StaffMember[];
  invitations: PendingInvitation[];
};

export function useWorkspaceData(
  me: Me | null,
  from: string,
  to: string,
  productPage: number,
  orderPage: number,
  productSearch: string,
  orderSearch: string,
  productSort: SortState<ProductSortField>,
  orderSort: SortState<OrderSortField>,
  onError: (error: unknown) => void,
) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const requestSequence = useRef(0);
  const snapshotRef = useRef<Snapshot | null>(null);

  const updateOrderStatus = useCallback(
    (id: string, status: Order["status"]) => {
      const cached = snapshotRef.current;
      if (!cached) return;
      const next = {
        ...cached,
        orders: {
          ...cached.orders,
          items: cached.orders.items.map((order) =>
            order.id === id ? { ...order, status } : order,
          ),
        },
      };
      snapshotRef.current = next;
      setSnapshot(next);
    },
    [],
  );

  const refresh = useCallback(
    async (force = false) => {
      if (!me) return;
      const requestId = ++requestSequence.current;
      const cached = snapshotRef.current;
      const previous =
        cached?.shopId === me.shopId &&
        cached.role === me.role &&
        cached.permissions === me.permissions.join() &&
        cached.avatarVersion === me.avatarVersion &&
        !force
          ? cached
          : null;
      setLoading(!cached);
      try {
        const [
          products,
          orders,
          productOptions,
          dashboard,
          stockMovements,
          staff,
          invitations,
        ] = await Promise.all([
          !can(me, "products.view")
            ? Promise.resolve({
                items: [],
                total: 0,
                page: productPage,
                pageSize: 20,
              } as Page<Product>)
            : previous?.productPage === productPage &&
                previous.productSearch === productSearch &&
                previous.productSort.field === productSort.field &&
                previous.productSort.direction === productSort.direction
              ? Promise.resolve(previous.products)
              : api<Page<Product>>(
                  `/products?page=${productPage}&search=${encodeURIComponent(productSearch)}&sortBy=${productSort.field}&sortDirection=${productSort.direction}`,
                ),
          !can(me, "orders.view")
            ? Promise.resolve({
                items: [],
                total: 0,
                page: orderPage,
                pageSize: 20,
              } as Page<Order>)
            : previous?.orderPage === orderPage &&
                previous.orderSearch === orderSearch &&
                previous.orderSort.field === orderSort.field &&
                previous.orderSort.direction === orderSort.direction
              ? Promise.resolve(previous.orders)
              : api<Page<Order>>(
                  `/orders?page=${orderPage}&search=${encodeURIComponent(orderSearch)}&sortBy=${orderSort.field}&sortDirection=${orderSort.direction}`,
                ),
          !can(me, "products.view")
            ? Promise.resolve([] as Product[])
            : previous
              ? Promise.resolve(previous.productOptions)
              : api<Page<Product>>("/products?pageSize=100").then(
                  (page) => page.items,
                ),
          !can(me, "dashboard.view")
            ? Promise.resolve(null)
            : previous?.from === from &&
                previous.to === to &&
                previous.timeZone === timeZone
              ? Promise.resolve(previous.dashboard)
              : api<Dashboard>(
                  `/dashboard?from=${from}&to=${to}&timeZone=${encodeURIComponent(timeZone)}`,
                ),
          !can(me, "stock.view") || can(me, "dashboard.view")
            ? Promise.resolve([] as Movement[])
            : previous
              ? Promise.resolve(previous.stockMovements)
              : api<Movement[]>("/stock/history"),
          me.role === "owner"
            ? previous
              ? Promise.resolve(previous.staff)
              : api<StaffMember[]>("/staff")
            : Promise.resolve([]),
          me.role === "owner"
            ? previous
              ? Promise.resolve(previous.invitations)
              : api<PendingInvitation[]>("/invitations")
            : Promise.resolve([]),
        ]);
        if (requestId === requestSequence.current) {
          const next = {
            shopId: me.shopId,
            role: me.role,
            permissions: me.permissions.join(),
            avatarVersion: me.avatarVersion,
            from,
            to,
            timeZone,
            productPage,
            orderPage,
            productSearch,
            orderSearch,
            productSort,
            orderSort,
            products,
            orders,
            productOptions,
            dashboard,
            stockMovements,
            staff,
            invitations,
          };
          snapshotRef.current = next;
          setSnapshot(next);
        }
      } catch (error) {
        if (requestId === requestSequence.current) throw error;
      } finally {
        if (requestId === requestSequence.current) setLoading(false);
      }
    },
    [
      me,
      from,
      to,
      productPage,
      orderPage,
      productSearch,
      orderSearch,
      productSort,
      orderSort,
    ],
  );

  useEffect(() => {
    void refresh().catch(onError);
    return () => {
      requestSequence.current++;
    };
  }, [refresh, onError]);
  const current =
    snapshot?.shopId === me?.shopId &&
    snapshot?.role === me?.role &&
    snapshot?.permissions === me?.permissions.join()
      ? snapshot
      : null;
  return {
    products: current?.products ?? {
      items: [],
      total: 0,
      page: productPage,
      pageSize: 20,
    },
    orders: current?.orders ?? {
      items: [],
      total: 0,
      page: orderPage,
      pageSize: 20,
    },
    productOptions: current?.productOptions ?? [],
    loading,
    productsPending: Boolean(
      current && current.productSearch !== productSearch,
    ),
    ordersPending: Boolean(current && current.orderSearch !== orderSearch),
    dashboard:
      current?.from === from && current.to === to ? current.dashboard : null,
    stockMovements: current?.stockMovements ?? [],
    staff: current?.staff ?? [],
    invitations: current?.invitations ?? [],
    refresh,
    updateOrderStatus,
  };
}
