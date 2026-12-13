import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api/client";
import type { Dashboard, Me, Order, Product, StaffMember } from "../api/types";

type Snapshot = {
  shopId: string;
  from: string;
  to: string;
  products: Product[];
  orders: Order[];
  dashboard: Dashboard;
  staff: StaffMember[];
};

export function useWorkspaceData(
  me: Me | null,
  from: string,
  to: string,
  onError: (message: string) => void,
) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const requestSequence = useRef(0);

  const refresh = useCallback(async () => {
    if (!me) return;
    const requestId = ++requestSequence.current;
    const [products, orders, dashboard, staff] = await Promise.all([
      api<Product[]>("/products"),
      api<Order[]>("/orders"),
      api<Dashboard>(`/dashboard?from=${from}&to=${to}`),
      me.role === "owner" ? api<StaffMember[]>("/staff") : Promise.resolve([]),
    ]);
    if (requestId === requestSequence.current) {
      setSnapshot({
        shopId: me.shopId,
        from,
        to,
        products,
        orders,
        dashboard,
        staff,
      });
    }
  }, [me, from, to]);

  useEffect(() => {
    void refresh().catch((error: Error) => onError(error.message));
  }, [refresh, onError]);
  const current = snapshot?.shopId === me?.shopId ? snapshot : null;
  return {
    products: current?.products ?? [],
    orders: current?.orders ?? [],
    dashboard:
      current?.from === from && current.to === to ? current.dashboard : null,
    staff: current?.staff ?? [],
    refresh,
  };
}
