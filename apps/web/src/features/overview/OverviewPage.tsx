import {
  ArrowRight,
  BarChart3,
  Boxes,
  History,
  Plus,
  TrendingUp,
  TriangleAlert,
} from "lucide-react";
import type { Dashboard, Me, Tab } from "../../api/types";
import { date, fmt } from "../../shared/format";
import { Empty, Stat, Status } from "../../shared/ui";
import { DateRangeControl } from "../../shared/DateRangeControl";
import { BasketIcon, ProductsIcon } from "../../shared/icons";
import {
  OrderStatusChart,
  SalesTrendChart,
  StockFlowChart,
} from "./DashboardCharts";
import { MovementPreview } from "../../shared/MovementPreview";
import { canOpenTab, can } from "../../shared/permissions";

function ListSkeleton() {
  return (
    <div className="list" aria-label="Loading activity">
      {[0, 1].map((index) => (
        <div
          className="list-row dashboard-loading-row"
          key={index}
          aria-hidden="true"
        >
          <span className="skeleton loading-row-icon" />
          <span className="skeleton loading-row-text" />
        </div>
      ))}
    </div>
  );
}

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
  onNewOrder?: () => void;
}) {
  return (
    <div className="dashboard-overview">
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
            , {me.name.split(" ")[0]}
          </h1>
          <p>Here’s what’s happening in your shop today.</p>
        </div>
        {onNewOrder && (
          <button className="primary" onClick={onNewOrder}>
            <Plus size={18} /> New order
          </button>
        )}
      </div>
      <div className="range">
        <span>Reporting period</span>
        <DateRangeControl
          from={from}
          to={to}
          onChange={(start, end) => {
            onFromChange(start);
            onToChange(end);
          }}
        />
      </div>
      {dashboard ? (
        <div className="stat-grid">
          <Stat
            icon={<TrendingUp />}
            label="Sales"
            value={fmt(dashboard?.summary.sales_minor || 0, me.currency)}
            note="Completed orders in range"
            color="mint"
            onViewAll={
              can(me, "orders.view") ? () => onNavigate("orders") : undefined
            }
          />
          <Stat
            icon={<BasketIcon />}
            label="Orders completed"
            value={dashboard?.summary.completed_orders || 0}
            note="In selected date range"
            color="blue"
            onViewAll={
              can(me, "orders.view") ? () => onNavigate("orders") : undefined
            }
          />
          <Stat
            icon={<TriangleAlert />}
            label="Low stock items"
            value={dashboard?.summary.low_stock_count || 0}
            note="At or below reorder level now"
            color="amber"
            onViewAll={
              can(me, "products.view")
                ? () => onNavigate("products")
                : undefined
            }
          />
          <Stat
            icon={<BarChart3 />}
            label="Net stock change"
            value={dashboard?.summary.stock_change || 0}
            note="Units in selected range"
            color="purple"
            onViewAll={
              can(me, "stock.view") ? () => onNavigate("stock") : undefined
            }
          />
        </div>
      ) : (
        <div className="stat-grid" aria-label="Loading dashboard metrics">
          {Array.from({ length: 4 }, (_, index) => (
            <div
              className="stat card dashboard-loading-stat"
              key={index}
              aria-hidden="true"
            >
              <span className="skeleton loading-label" />
              <span className="skeleton loading-value" />
              <span className="skeleton loading-note" />
            </div>
          ))}
        </div>
      )}
      {dashboard ? (
        <div className="dashboard-chart-grid">
          <SalesTrendChart trend={dashboard.trend} currency={me.currency} />
          <OrderStatusChart status={dashboard.orderStatus} />
          <StockFlowChart trend={dashboard.trend} />
        </div>
      ) : (
        <div
          className="dashboard-chart-grid"
          aria-label="Loading dashboard charts"
        >
          {Array.from({ length: 3 }, (_, index) => (
            <div
              className="card analytics-card dashboard-loading-chart"
              key={index}
              aria-hidden="true"
            >
              <span className="skeleton loading-chart-title" />
              <span className="skeleton loading-chart-plot" />
            </div>
          ))}
        </div>
      )}
      <div className="section-grid">
        <section className="card">
          <div className="card-head">
            <div>
              <h2>Low stock alerts</h2>
              <p>Products that need your attention</p>
            </div>
            {canOpenTab(me, "products") && (
              <button
                className="text-button overview-action"
                onClick={() => onNavigate("products")}
              >
                <span>View all</span> <ArrowRight size={16} />
              </button>
            )}
          </div>
          {!dashboard ? (
            <ListSkeleton />
          ) : dashboard.lowStock.length ? (
            <div
              className="list"
              aria-label="Low stock alerts"
              tabIndex={dashboard.lowStock.length > 3 ? 0 : undefined}
            >
              {dashboard.lowStock.map((p) => (
                <div className="list-row" key={p.id}>
                  <span className="product-icon">
                    <ProductsIcon size={18} />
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
            {canOpenTab(me, "orders") && (
              <button
                className="text-button overview-action"
                onClick={() => onNavigate("orders")}
              >
                <span>View all</span> <ArrowRight size={16} />
              </button>
            )}
          </div>
          {!dashboard ? (
            <ListSkeleton />
          ) : dashboard.recentOrders.length ? (
            <div
              className="list"
              aria-label="Recent orders"
              tabIndex={dashboard.recentOrders.length > 3 ? 0 : undefined}
            >
              {dashboard.recentOrders.map((o) => (
                <div className="list-row" key={o.id}>
                  <span className="product-icon blue">
                    <BasketIcon size={18} />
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
              icon={<BasketIcon />}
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
          {canOpenTab(me, "stock") && (
            <button
              className="text-button overview-action"
              onClick={() => onNavigate("stock")}
            >
              <span>View history</span> <ArrowRight size={16} />
            </button>
          )}
        </div>
        {!dashboard ? (
          <ListSkeleton />
        ) : dashboard.recentMovements.length ? (
          <MovementPreview movements={dashboard.recentMovements} />
        ) : (
          <Empty
            icon={<History />}
            title="No stock changes yet"
            text="Receive stock to start your inventory history."
          />
        )}
      </section>
    </div>
  );
}
