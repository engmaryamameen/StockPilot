import { useId, useState } from "react";
import { Boxes, TrendingUp } from "lucide-react";
import type { Dashboard } from "../../api/types";
import { fmt } from "../../shared/format";

type TrendPoint = Dashboard["trend"][number];

const shortDate = (value: string) =>
  new Date(`${value}T00:00:00Z`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

function ChartTable({
  headers,
  rows,
}: {
  headers: string[];
  rows: (string | number)[][];
}) {
  return (
    <div className="sr-only">
      <table>
        <thead>
          <tr>
            {headers.map((header) => (
              <th scope="col" key={header}>
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {row.map((value, cell) =>
                cell === 0 ? (
                  <th scope="row" key={cell}>
                    {value}
                  </th>
                ) : (
                  <td key={cell}>{value}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SalesTrendChart({
  trend,
  currency,
}: {
  trend: TrendPoint[];
  currency: string;
}) {
  const gradientId = useId().replace(/:/g, "");
  const [active, setActive] = useState<number | null>(null);
  const values = trend.map((point) => Number(point.sales_minor));
  const total = values.reduce((sum, value) => sum + value, 0);
  const maximum = Math.max(...values, 1);
  const positions = values.map((value, index) => ({
    x: trend.length === 1 ? 300 : 22 + (index * 556) / (trend.length - 1),
    y: 164 - (value / maximum) * 126,
  }));
  const line = positions
    .map(({ x, y }, index) => `${index ? "L" : "M"}${x},${y}`)
    .join(" ");
  const area = positions.length
    ? `${line} L${positions.at(-1)?.x},164 L${positions[0].x},164 Z`
    : "";

  return (
    <section className="card analytics-card sales-chart">
      <div className="analytics-card-head">
        <div>
          <h2>Sales trend</h2>
          <p>Completed orders across the reporting period</p>
        </div>
        <span className="chart-total">{fmt(total, currency)}</span>
      </div>
      <div className="analytics-card-body" onMouseLeave={() => setActive(null)}>
        {total > 0 ? (
          <>
            {active !== null && (
              <div
                className="chart-tooltip"
                role="status"
                style={{
                  left: `clamp(86px, ${(positions[active].x / 600) * 100}%, calc(100% - 86px))`,
                }}
              >
                <span>
                  {shortDate(trend[active].from)} –{" "}
                  {shortDate(trend[active].to)}
                </span>
                <strong>{fmt(trend[active].sales_minor, currency)}</strong>
                <small>
                  {trend[active].completed_orders} completed{" "}
                  {trend[active].completed_orders === 1 ? "order" : "orders"}
                </small>
              </div>
            )}
            <svg
              className="sales-plot"
              viewBox="0 0 600 185"
              role="img"
              aria-label={`Sales trend across ${trend.length} time periods, totaling ${fmt(total, currency)}`}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor="var(--chart-sales)"
                    stopOpacity=".22"
                  />
                  <stop
                    offset="100%"
                    stopColor="var(--chart-sales)"
                    stopOpacity="0"
                  />
                </linearGradient>
              </defs>
              {[38, 101, 164].map((y) => (
                <line
                  key={y}
                  x1="22"
                  x2="578"
                  y1={y}
                  y2={y}
                  className="chart-grid-line"
                />
              ))}
              <path d={area} fill={`url(#${gradientId})`} />
              <path d={line} className="sales-line" />
              {positions.map(({ x, y }, index) => (
                <g
                  key={index}
                  className="sales-point"
                  tabIndex={0}
                  role="button"
                  aria-label={`${shortDate(trend[index].from)} to ${shortDate(trend[index].to)}: ${fmt(trend[index].sales_minor, currency)} in ${trend[index].completed_orders} completed orders`}
                  onMouseEnter={() => setActive(index)}
                  onFocus={() => setActive(index)}
                  onClick={() => setActive(index)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setActive(index);
                    }
                  }}
                >
                  <circle cx={x} cy={y} r="14" fill="transparent" />
                  <circle
                    cx={x}
                    cy={y}
                    r={active === index ? 6 : 4}
                    className="sales-dot"
                  />
                </g>
              ))}
            </svg>
            <div
              className="chart-axis"
              style={{ gridTemplateColumns: `repeat(${trend.length}, 1fr)` }}
            >
              {trend.map((point, index) => (
                <span
                  key={point.from}
                  className={index % 2 ? "secondary-tick" : ""}
                  title={`${shortDate(point.from)} – ${shortDate(point.to)}`}
                >
                  {shortDate(point.from)}
                </span>
              ))}
            </div>
          </>
        ) : (
          <div className="chart-empty">
            <span className="chart-empty-icon" aria-hidden="true">
              <TrendingUp size={22} strokeWidth={1.8} />
            </span>
            <strong>No completed sales in this period</strong>
            <span>Completed orders will draw the sales trend here.</span>
          </div>
        )}
      </div>
      <ChartTable
        headers={["Period", "Sales", "Completed orders"]}
        rows={trend.map((point) => [
          `${shortDate(point.from)} – ${shortDate(point.to)}`,
          fmt(point.sales_minor, currency),
          point.completed_orders,
        ])}
      />
    </section>
  );
}

export function OrderStatusChart({
  status,
}: {
  status: Dashboard["orderStatus"];
}) {
  const [activeStatus, setActiveStatus] = useState<number | null>(null);
  const total = status.completed + status.draft + status.cancelled;
  const completed = (status.completed / (total || 1)) * 100;
  const draft = (status.draft / (total || 1)) * 100;
  const segments = [
    {
      label: "Completed",
      count: status.completed,
      color: "var(--chart-status-completed)",
    },
    { label: "Draft", count: status.draft, color: "var(--chart-status-draft)" },
    {
      label: "Cancelled",
      count: status.cancelled,
      color: "var(--chart-status-cancelled)",
    },
  ];
  const ring = total
    ? `conic-gradient(var(--chart-status-completed) 0 ${completed}%, var(--chart-status-draft) ${completed}% ${completed + draft}%, var(--chart-status-cancelled) ${completed + draft}% 100%)`
    : undefined;
  const selectSegment = (clientX: number, clientY: number, rect: DOMRect) => {
    const x = clientX - rect.left - rect.width / 2;
    const y = clientY - rect.top - rect.height / 2;
    const radius = Math.hypot(x, y);
    if (!total || radius < rect.width * 0.37 || radius > rect.width / 2) {
      setActiveStatus(null);
      return;
    }
    const degrees = ((Math.atan2(y, x) * 180) / Math.PI + 450) % 360;
    setActiveStatus(
      degrees < completed * 3.6
        ? 0
        : degrees < (completed + draft) * 3.6
          ? 1
          : 2,
    );
  };

  return (
    <section className="card analytics-card order-status-chart">
      <div className="analytics-card-head">
        <div>
          <h2>Order status</h2>
          <p>Orders created in the selected period</p>
        </div>
      </div>
      <div className="order-status-body">
        {activeStatus !== null && total > 0 && (
          <div className="chart-tooltip status-tooltip" role="status">
            <strong>
              {segments[activeStatus].label}: {segments[activeStatus].count}
            </strong>
            <small>
              {Math.round((segments[activeStatus].count / total) * 100)}% of
              orders
            </small>
          </div>
        )}
        <button
          type="button"
          className={`status-ring${total ? "" : " is-empty"}`}
          style={{ background: ring }}
          aria-label={`${total} orders: ${status.completed} completed, ${status.draft} draft, ${status.cancelled} cancelled`}
          onMouseMove={(event) =>
            selectSegment(
              event.clientX,
              event.clientY,
              event.currentTarget.getBoundingClientRect(),
            )
          }
          onMouseLeave={() => setActiveStatus(null)}
          onFocus={() =>
            setActiveStatus(segments.findIndex((segment) => segment.count > 0))
          }
          onBlur={() => setActiveStatus(null)}
          onClick={(event) =>
            selectSegment(
              event.clientX,
              event.clientY,
              event.currentTarget.getBoundingClientRect(),
            )
          }
        >
          <div>
            <strong>{total}</strong>
            <span>{total === 1 ? "order" : "orders"}</span>
          </div>
        </button>
        <ul className="status-legend">
          {segments.map((segment) => (
            <li key={segment.label}>
              <span
                className="legend-dot"
                style={{ background: segment.color }}
              />
              <span>{segment.label}</span>
              <strong>{segment.count}</strong>
            </li>
          ))}
        </ul>
      </div>
      <ChartTable
        headers={["Status", "Orders"]}
        rows={segments.map((segment) => [segment.label, segment.count])}
      />
    </section>
  );
}

export function StockFlowChart({ trend }: { trend: TrendPoint[] }) {
  const [active, setActive] = useState<number | null>(null);
  const received = trend.reduce((sum, point) => sum + point.received_units, 0);
  const removed = trend.reduce((sum, point) => sum + point.removed_units, 0);
  const maximum = Math.max(
    ...trend.map((point) =>
      Math.max(point.received_units, point.removed_units),
    ),
    1,
  );

  return (
    <section className="card analytics-card stock-flow-chart">
      <div className="analytics-card-head">
        <div>
          <h2>Stock movement</h2>
          <p>Units added and removed in the selected period</p>
        </div>
      </div>
      {received + removed > 0 ? (
        <>
          <div className="stock-flow-summary">
            <span>
              <i className="legend-dot stock-in" /> {received} added
            </span>
            <span>
              <i className="legend-dot stock-out" /> {removed} removed
            </span>
          </div>
          <div
            className="stock-bars"
            style={{ gridTemplateColumns: `repeat(${trend.length}, 1fr)` }}
            onMouseLeave={() => setActive(null)}
          >
            {active !== null && (
              <div
                className="chart-tooltip stock-tooltip"
                role="status"
                style={{
                  left: `clamp(86px, ${((active + 0.5) / trend.length) * 100}%, calc(100% - 86px))`,
                }}
              >
                <span>
                  {shortDate(trend[active].from)} –{" "}
                  {shortDate(trend[active].to)}
                </span>
                <strong>
                  +{trend[active].received_units} in · −
                  {trend[active].removed_units} out
                </strong>
              </div>
            )}
            {trend.map((point, index) => (
              <button
                type="button"
                className="stock-bar-group"
                key={point.from}
                disabled={point.received_units + point.removed_units === 0}
                aria-label={`${shortDate(point.from)} to ${shortDate(point.to)}: ${point.received_units} units added, ${point.removed_units} removed`}
                onMouseEnter={() => setActive(index)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(index)}
                onClick={() => setActive(index)}
              >
                <div className="stock-bar-pair" aria-hidden="true">
                  <span
                    className="stock-in"
                    style={{
                      height: `${(point.received_units / maximum) * 100}%`,
                    }}
                  />
                  <span
                    className="stock-out"
                    style={{
                      height: `${(point.removed_units / maximum) * 100}%`,
                    }}
                  />
                </div>
                <span
                  className={index % 2 ? "secondary-tick" : ""}
                  title={`${shortDate(point.from)} – ${shortDate(point.to)}`}
                >
                  {shortDate(point.from)}
                </span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="chart-empty stock-empty">
          <span className="chart-empty-icon" aria-hidden="true">
            <Boxes size={22} strokeWidth={1.8} />
          </span>
          <strong>No stock changes in this period</strong>
          <span>Received and sold units will appear here.</span>
        </div>
      )}
      <ChartTable
        headers={["Period", "Added", "Removed"]}
        rows={trend.map((point) => [
          `${shortDate(point.from)} – ${shortDate(point.to)}`,
          point.received_units,
          point.removed_units,
        ])}
      />
    </section>
  );
}
