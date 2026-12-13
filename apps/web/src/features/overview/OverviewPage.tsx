import {
  ArrowRight,
  BarChart3,
  Boxes,
  ClipboardList,
  History,
  Package,
  Plus,
  ShoppingBag,
  TrendingUp,
  TriangleAlert,
} from "lucide-react";
import type { Dashboard, Me, Tab } from "../../api/types";
import { date, fmt } from "../../shared/format";
import { Empty, MovementRow, Stat, Status } from "../../shared/ui";
export function OverviewPage({
  me,
  dashboard,
  from,
  to,
  onFromChange,
  onToChange,
  onNavigate,
  onNewOrder,
}: {
  me: Me;
  dashboard: Dashboard | null;
  from: string;
  to: string;
  onFromChange: (date: string) => void;
  onToChange: (date: string) => void;
  onNavigate: (tab: Tab) => void;
  onNewOrder: () => void;
}) {
  return (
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
        <button className="primary" onClick={onNewOrder}>
          <Plus size={18} /> New order
        </button>
      </div>
      <div className="range">
        <span>Showing</span>
        <input
          aria-label="Start date"
          type="date"
          value={from}
          onChange={(e) => onFromChange(e.target.value)}
        />
        <span>to</span>
        <input
          aria-label="End date"
          type="date"
          value={to}
          onChange={(e) => onToChange(e.target.value)}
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
              onClick={() => onNavigate("products")}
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
              onClick={() => onNavigate("orders")}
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
          <button className="text-button" onClick={() => onNavigate("stock")}>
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
  );
}
