type ChartKind = "sales" | "orders" | "stock";

const metricColors = ["mint", "blue", "amber", "purple"] as const;

export function MetricSkeletons() {
  return (
    <div
      className="stat-grid"
      role="status"
      aria-label="Loading dashboard metrics"
    >
      {metricColors.map((color) => (
        <div
          className={`stat card stat-surface-${color} dashboard-loading-stat`}
          key={color}
          aria-hidden="true"
        >
          <span className="skeleton stat-icon loading-stat-icon" />
          <span className="skeleton loading-label" />
          <span className="skeleton loading-value" />
          <div className="stat-foot">
            <span className="skeleton loading-note" />
            <span className="skeleton loading-stat-action" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ChartSkeleton({ kind }: { kind: ChartKind }) {
  return (
    <section
      className="card analytics-card dashboard-loading-chart"
      aria-hidden="true"
    >
      <div className="analytics-card-head">
        <div className="loading-chart-heading">
          <span className="skeleton loading-chart-title" />
          <span className="skeleton loading-chart-subtitle" />
        </div>
        {kind === "sales" && <span className="skeleton loading-chart-total" />}
      </div>
      {kind === "orders" ? (
        <div className="order-status-body">
          <span className="skeleton loading-status-ring" />
          <div className="loading-status-legend">
            {[0, 1, 2].map((item) => (
              <span className="skeleton" key={item} />
            ))}
          </div>
        </div>
      ) : kind === "sales" ? (
        <div className="analytics-card-body loading-sales-body">
          <div className="loading-sales-plot">
            {[0, 1, 2].map((item) => (
              <span className="loading-chart-gridline" key={item} />
            ))}
            <span className="skeleton loading-sales-line" />
          </div>
          <div className="loading-chart-axis">
            {Array.from({ length: 8 }, (_, item) => (
              <span className="skeleton" key={item} />
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="loading-stock-summary">
            <span className="skeleton" />
            <span className="skeleton" />
          </div>
          <div className="loading-stock-bars">
            {Array.from({ length: 8 }, (_, item) => (
              <div key={item}>
                <span className="skeleton loading-stock-bar" />
                <span className="skeleton loading-stock-tick" />
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export function ChartSkeletons() {
  return (
    <div
      className="dashboard-chart-grid"
      role="status"
      aria-label="Loading dashboard charts"
    >
      <ChartSkeleton kind="sales" />
      <ChartSkeleton kind="orders" />
      <ChartSkeleton kind="stock" />
    </div>
  );
}

export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="list" role="status" aria-label="Loading activity">
      {Array.from({ length: rows }, (_, index) => (
        <div
          className="list-row dashboard-loading-row"
          key={index}
          aria-hidden="true"
        >
          <span className="skeleton loading-row-icon" />
          <div className="row-main">
            <span className="skeleton loading-row-title" />
            <span className="skeleton loading-row-subtitle" />
          </div>
          <span className="skeleton loading-row-status" />
        </div>
      ))}
    </div>
  );
}
