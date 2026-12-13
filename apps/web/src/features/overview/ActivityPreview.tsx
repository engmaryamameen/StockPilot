import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import type { Movement } from "../../api/types";
import { date } from "../../shared/format";

export function ActivityPreview({ movements }: { movements: Movement[] }) {
  return (
    <div className="activity-preview">
      <div className="activity-columns" aria-hidden="true">
        <span>Product</span>
        <span>Movement</span>
        <span>Details</span>
        <span>Units</span>
      </div>
      <ul className="activity-entries">
        {movements.map((movement) => {
          const received = movement.delta > 0;
          return (
            <li className="activity-entry" key={movement.id}>
              <div className="activity-product">
                <span
                  className={`product-icon ${received ? "mint" : "amber"}`}
                  aria-hidden="true"
                >
                  {received ? (
                    <ArrowDownLeft size={18} />
                  ) : (
                    <ArrowUpRight size={18} />
                  )}
                </span>
                <span className="activity-product-text">
                  <strong>{movement.product_name}</strong>
                  <small>{movement.actor_name}</small>
                </span>
              </div>
              <span
                className={`activity-kind ${received ? "received" : "removed"}`}
              >
                {movement.kind.replaceAll("_", " ")}
              </span>
              <span className="activity-detail">
                <strong>{movement.reason}</strong>
                <small>{date(movement.created_at)}</small>
              </span>
              <strong
                className={`activity-units ${received ? "positive" : "negative"}`}
              >
                {received ? "+" : ""}
                {movement.delta}
              </strong>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
