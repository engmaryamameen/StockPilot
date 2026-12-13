import { Download, Plus, ShoppingBag } from "lucide-react";
import type { Me, Order, Page } from "../../api/types";
import { date, fmt } from "../../shared/format";
import { Empty, Status } from "../../shared/ui";
import { Pagination } from "../../shared/Pagination";
export function OrdersPage({
  me,
  orders,
  pagination,
  onPageChange,
  onExport,
  onNewOrder,
  onComplete,
  onCancel,
}: {
  me: Me;
  orders: Order[];
  pagination: Page<Order>;
  onPageChange: (page: number) => void;
  onExport: () => void;
  onNewOrder: () => void;
  onComplete: (order: Order) => void;
  onCancel: (order: Order) => void;
}) {
  return (
    <>
      <div className="page-heading">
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
          <button className="primary" onClick={onNewOrder}>
            <Plus size={18} /> New order
          </button>
        </div>
      </div>
      <div className="card table-card">
        {orders.length ? (
          <>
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
                            <button onClick={() => onComplete(o)}>
                              Complete
                            </button>
                          )}
                          {o.status !== "cancelled" && (
                            <button onClick={() => onCancel(o)}>Cancel</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mobile-cards">
              {orders.map((o) => (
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
                  {o.status !== "cancelled" && (
                    <div className="record-actions">
                      {o.status === "draft" && (
                        <button
                          className="primary"
                          onClick={() => onComplete(o)}
                        >
                          Complete order
                        </button>
                      )}
                      <button className="secondary" onClick={() => onCancel(o)}>
                        Cancel order
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
            <Pagination result={pagination} onPageChange={onPageChange} />
          </>
        ) : (
          <Empty
            icon={<ShoppingBag />}
            title="No orders yet"
            text="Create a draft order to start selling."
          />
        )}
      </div>
    </>
  );
}
