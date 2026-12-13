import { useState } from "react";
import type { Product } from "../../api/types";
import { Field } from "../../shared/ui";

export function StockForm({
  products,
  onSave,
}: {
  products: Product[];
  onSave: (v: unknown) => void;
}) {
  const [productId, setProductId] = useState(products[0]?.id || ""),
    [kind, setKind] = useState("received"),
    [quantity, setQuantity] = useState("1"),
    [direction, setDirection] = useState("increase"),
    [reason, setReason] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({
          productId,
          kind,
          quantity: Number(quantity),
          direction,
          reason,
        });
      }}
    >
      <Field label="Product">
        <select
          required
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
        >
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {p.quantity} in stock
            </option>
          ))}
        </select>
      </Field>
      <div className="form-grid">
        <Field label="Change type">
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="received">Received from supplier</option>
            <option value="sale">Direct sale</option>
            <option value="return">Customer return</option>
            <option value="damaged">Damaged item</option>
            <option value="correction">Manual correction</option>
          </select>
        </Field>
        <Field label="Quantity">
          <input
            required
            type="number"
            min="1"
            step="1"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </Field>
      </div>
      {kind === "correction" && (
        <Field label="Direction">
          <select
            value={direction}
            onChange={(e) => setDirection(e.target.value)}
          >
            <option value="increase">Increase</option>
            <option value="decrease">Decrease</option>
          </select>
        </Field>
      )}
      <Field label="Reason or supplier note">
        <textarea
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Why did this stock change?"
        />
      </Field>
      <div className="form-actions">
        <button className="primary" type="submit">
          Record change
        </button>
      </div>
    </form>
  );
}
