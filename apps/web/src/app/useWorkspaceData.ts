import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api/client";
import type {
  Dashboard,
  Me,
  Order,
  Page,
  Product,
  StaffMember,
} from "../api/types";

type Snapshot = {
  shopId: string;
  role: Me["role"];
  from: string;
  to: string;
  productPage: number;
  orderPage: number;
  productSearch: string;
  products: Page<Product>;
  orders: Page<Order>;
  productOptions: Product[];
  dashboard: Dashboard;
  staff: StaffMember[];
};

export function useWorkspaceData(
  me: Me | null,
  from: string,
  to: string,
  productPage: number,
  orderPage: number,
  productSearch: string,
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
        cached?.shopId === me.shopId && cached.role === me.role && !force
          ? cached
          : null;
      setLoading(true);
      try {
        const [products, orders, productOptions, dashboard, staff] =
          await Promise.all([
            previous?.productPage === productPage &&
            previous.productSearch === productSearch
              ? Promise.resolve(previous.products)
              : api<Page<Product>>(
                  `/products?page=${productPage}&search=${encodeURIComponent(productSearch)}`,
                ),
            previous?.orderPage === orderPage
              ? Promise.resolve(previous.orders)
              : api<Page<Order>>(`/orders?page=${orderPage}`),
            previous
              ? Promise.resolve(previous.productOptions)
              : api<Page<Product>>("/products?pageSize=100").then(
                  (page) => page.items,
                ),
            previous?.from === from && previous.to === to
              ? Promise.resolve(previous.dashboard)
              : api<Dashboard>(`/dashboard?from=${from}&to=${to}`),
            me.role === "owner"
              ? previous
                ? Promise.resolve(previous.staff)
                : api<StaffMember[]>("/staff")
              : Promise.resolve([]),
          ]);
        if (requestId === requestSequence.current) {
          const next = {
            shopId: me.shopId,
            role: me.role,
            from,
            to,
            productPage,
            orderPage,
            productSearch,
            products,
            orders,
            productOptions,
            dashboard,
            staff,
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
    [me, from, to, productPage, orderPage, productSearch],
  );

  useEffect(() => {
    void refresh().catch(onError);
    return () => {
      requestSequence.current++;
    };
  }, [refresh, onError]);
  const current = snapshot?.shopId === me?.shopId ? snapshot : null;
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
    dashboard:
      current?.from === from && current.to === to ? current.dashboard : null,
    staff: current?.staff ?? [],
    refresh,
  };
}
