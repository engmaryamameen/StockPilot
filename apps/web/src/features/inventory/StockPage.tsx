import { History, Plus } from "lucide-react";
import type { Dashboard } from "../../api/types";
import { Empty, MovementRow } from "../../shared/ui";
export function StockPage({
  dashboard,
  onRecord,
}: {
  dashboard: Dashboard | null;
  onRecord: () => void;
}) {
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">EVERY CHANGE, ACCOUNTED FOR</div>
          <h1>Stock history</h1>
          <p>Receive items and trace every change to your inventory.</p>
        </div>
        <button className="primary" onClick={onRecord}>
          <Plus size={18} /> Record stock
        </button>
      </div>
      <div className="card">
        <div className="card-head">
          <div>
            <h2>Latest movements</h2>
            <p>Select a product on the Products page for its full history.</p>
          </div>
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
            title="No movements yet"
            text="Record received stock or a correction to begin."
          />
        )}
      </div>
    </>
  );
}
