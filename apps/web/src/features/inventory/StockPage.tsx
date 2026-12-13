import { History, Plus } from "lucide-react";
import type { Movement } from "../../api/types";
import { Empty } from "../../shared/ui";
import { MovementPreview } from "../../shared/MovementPreview";
export function StockPage({
  movements,
  onRecord,
}: {
  movements: Movement[];
  onRecord?: () => void;
}) {
  return (
    <div className="stock-history-page">
      <div className="page-heading page-heading--compact">
        <div>
          <div className="eyebrow">EVERY CHANGE, ACCOUNTED FOR</div>
          <h1>Stock history</h1>
          <p>Receive items and trace every change to your inventory.</p>
        </div>
        {onRecord && (
          <button className="primary" onClick={onRecord}>
            <Plus size={18} /> Record stock
          </button>
        )}
      </div>
      <div className="card stock-history-card">
        <div className="card-head">
          <div>
            <h2>Latest movements</h2>
            <p>Select a product on the Products page for its full history.</p>
          </div>
        </div>
        {movements.length ? (
          <MovementPreview movements={movements} />
        ) : (
          <Empty
            icon={<History />}
            title="No movements yet"
            text="Record received stock or a correction to begin."
          />
        )}
      </div>
    </div>
  );
}
