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

const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

type Snapshot = {
  shopId: string;
  role: Me["role"];
  permissions: string;
  from: string;
  to: string;
  timeZone: string;
  productPage: number;
  orderPage: number;
  productSearch: string;
  orderSearch: string;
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
  onError: (error: unknown) => void,
) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const requestSequence = useRef(0);
  const snapshotRef = useRef<Snapshot | null>(null);

  const refresh = useCallback(
    async (force = false) => {
      if (!me) return;
      const requestId = ++requestSequence.current;
      const cached = snapshotRef.current;
      const previous =
        cached?.shopId === me.shopId &&
        cached.role === me.role &&
        cached.permissions === me.permissions.join() &&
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
                previous.productSearch === productSearch
              ? Promise.resolve(previous.products)
              : api<Page<Product>>(
                  `/products?page=${productPage}&search=${encodeURIComponent(productSearch)}`,
                ),
          !can(me, "orders.view")
            ? Promise.resolve({
                items: [],
                total: 0,
                page: orderPage,
                pageSize: 20,
              } as Page<Order>)
            : previous?.orderPage === orderPage &&
                previous.orderSearch === orderSearch
              ? Promise.resolve(previous.orders)
              : api<Page<Order>>(
                  `/orders?page=${orderPage}&search=${encodeURIComponent(orderSearch)}`,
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
            from,
            to,
            timeZone,
            productPage,
            orderPage,
            productSearch,
            orderSearch,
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
    [me, from, to, productPage, orderPage, productSearch, orderSearch],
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
    productsPending:
      current?.productSearch !== productSearch ||
      current?.productPage !== productPage,
    ordersPending:
      current?.orderSearch !== orderSearch || current?.orderPage !== orderPage,
    dashboard:
      current?.from === from && current.to === to ? current.dashboard : null,
    stockMovements: current?.stockMovements ?? [],
    staff: current?.staff ?? [],
    invitations: current?.invitations ?? [],
    refresh,
  };
}
