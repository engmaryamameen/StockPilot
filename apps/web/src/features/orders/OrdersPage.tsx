import { Download, Plus } from "lucide-react";
import { BasketIcon } from "../../shared/icons";
import type { Me, Order, Page } from "../../api/types";
import { date, fmt } from "../../shared/format";
import { Empty, Status } from "../../shared/ui";
import { Pagination, pageRowNumber } from "../../shared/Pagination";
import { can } from "../../shared/permissions";
import { ClearSearchButton } from "../../shared/ClearSearchButton";
import { SortableHeader, type SortState } from "../../shared/SortableHeader";
import {
  MobileLoadingCards,
  TableLoadingRows,
} from "../../shared/TableLoading";

export type OrderSortField =
  "created" | "reference" | "customer" | "date" | "total" | "status";
export function OrdersPage({
  me,
  orders,
  pagination,
  search,
  pending,
  sort,
  onSort,
  onClearSearch,
  onPageChange,
  onExport,
  onNewOrder,
  pendingOrderId,
  onComplete,
  onCancel,
}: {
  me: Me;
  orders: Order[];
  pagination: Page<Order>;
  search: string;
  pending: boolean;
  sort: SortState<OrderSortField>;
  onSort: (field: OrderSortField) => void;
  onClearSearch: () => void;
  onPageChange: (page: number) => void;
  onExport: () => void;
  onNewOrder: () => void;
  pendingOrderId: string | null;
  onComplete: (order: Order) => void;
  onCancel: (order: Order) => void;
}) {
  return (
    <>
      <div className="page-heading page-heading--compact">
        <div>
          <div className="eyebrow">CUSTOMER ORDERS</div>
          <h1>Orders</h1>
          <p>Create a draft, then complete it when the sale is ready.</p>
        </div>
        <div className="heading-actions">
          {me.role === "owner" && (
            <button className="secondary" onClick={() => onExport()}>
              <Download size={17} /> Export CSV
            </button>
          )}
          {can(me, "orders.manage") && (
            <button className="primary" onClick={onNewOrder}>
              <Plus size={18} /> New order
            </button>
          )}
        </div>
      </div>
      <div className="card table-card">
        {search && (
          <div className="toolbar product-results-toolbar">
            <span className="count" aria-live="polite">
              {pending
                ? "Searching orders…"
                : `${pagination.total} ${pagination.total === 1 ? "order" : "orders"} matching “${search}”`}
            </span>
            <ClearSearchButton onClick={onClearSearch} />
          </div>
        )}
        {pending || orders.length ? (
          <>
            <div className="table-wrap" aria-busy={pending}>
              <table>
                <thead>
                  <tr>
                    <SortableHeader
                      label="No."
                      field="created"
                      sort={sort}
                      onSort={onSort}
                      className="row-number"
                    />
                    <SortableHeader
                      label="REFERENCE"
                      field="reference"
                      sort={sort}
                      onSort={onSort}
                    />
                    <SortableHeader
                      label="CUSTOMER"
                      field="customer"
                      sort={sort}
                      onSort={onSort}
                    />
                    <SortableHeader
                      label="DATE"
                      field="date"
                      sort={sort}
                      onSort={onSort}
                    />
                    <SortableHeader
                      label="TOTAL"
                      field="total"
                      sort={sort}
                      onSort={onSort}
                    />
                    <SortableHeader
                      label="STATUS"
                      field="status"
                      sort={sort}
                      onSort={onSort}
                    />
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {pending ? (
                    <TableLoadingRows columns={7} />
                  ) : (
                    orders.map((o, index) => (
                      <tr key={o.id}>
                        <td className="row-number">
                          {pageRowNumber(pagination, index)}
                        </td>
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
                            {can(me, "orders.manage") &&
                              o.status === "draft" && (
                                <button
                                  onClick={() => onComplete(o)}
                                  disabled={Boolean(pendingOrderId)}
                                >
                                  {pendingOrderId === o.id
                                    ? "Completing…"
                                    : "Complete"}
                                </button>
                              )}
                            {can(me, "orders.manage") &&
                              o.status !== "cancelled" && (
                                <button
                                  onClick={() => onCancel(o)}
                                  disabled={Boolean(pendingOrderId)}
                                >
                                  {pendingOrderId === o.id
                                    ? "Working…"
                                    : "Cancel"}
                                </button>
                              )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="mobile-cards" aria-busy={pending}>
              {pending ? (
                <MobileLoadingCards />
              ) : (
                orders.map((o) => (
                  <article className="mobile-record" key={o.id}>
                    <div className="record-head">
                      <strong>{o.reference}</strong>
                      <Status status={o.status} />
                    </div>
                    <div className="record-details">
                      <div>
                        <small>Customer</small>
                        <strong>{o.customer_name || "Walk-in"}</strong>
                      </div>
                      <div>
                        <small>Placed</small>
                        <strong>{date(o.created_at)}</strong>
                      </div>
                      <div>
                        <small>Total</small>
                        <strong>{fmt(o.total_minor, me.currency)}</strong>
                      </div>
                    </div>
                    {can(me, "orders.manage") && o.status !== "cancelled" && (
                      <div className="record-actions">
                        {o.status === "draft" && (
                          <button
                            className="primary"
                            onClick={() => onComplete(o)}
                            disabled={Boolean(pendingOrderId)}
                          >
                            {pendingOrderId === o.id
                              ? "Completing…"
                              : "Complete order"}
                          </button>
                        )}
                        <button
                          className="secondary"
                          onClick={() => onCancel(o)}
                          disabled={Boolean(pendingOrderId)}
                        >
                          {pendingOrderId === o.id
                            ? "Working…"
                            : "Cancel order"}
                        </button>
                      </div>
                    )}
                  </article>
                ))
              )}
            </div>
            <Pagination result={pagination} onPageChange={onPageChange} />
          </>
        ) : (
          <Empty
            icon={<BasketIcon />}
            title={search ? "No orders match" : "No orders yet"}
            text={
              search
                ? "Try another reference or customer name."
                : "Create a draft order to start selling."
            }
          />
        )}
      </div>
    </>
  );
}
