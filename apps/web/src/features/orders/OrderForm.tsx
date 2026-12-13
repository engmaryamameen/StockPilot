import { useState } from "react";
import { X } from "lucide-react";
import type { Product } from "../../api/types";
import { fmt } from "../../shared/format";
import { Field } from "../../shared/ui";

export function OrderForm({
  products,
  currency,
  onSave,
}: {
  products: Product[];
  currency: "PKR" | "USD";
  onSave: (v: unknown) => void;
}) {
  const [customerName, setCustomer] = useState(""),
    [items, setItems] = useState([
      { productId: products[0]?.id || "", quantity: 1 },
    ]);
  const update = (i: number, key: "productId" | "quantity", value: string) =>
    setItems(
      items.map((x, j) =>
        j === i
          ? { ...x, [key]: key === "quantity" ? Number(value) : value }
          : x,
      ),
    );
  const total = items.reduce(
    (sum, i) =>
      sum +
      (products.find((p) => p.id === i.productId)?.price_minor || 0) *
        i.quantity,
    0,
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ customerName, items });
      }}
    >
      <Field label="Customer name (optional)">
        <input
          value={customerName}
          onChange={(e) => setCustomer(e.target.value)}
          placeholder="Walk-in customer"
        />
      </Field>
      <div className="field">
        <span>Items</span>
      </div>
      {items.map((item, i) => (
        <div className="order-item" key={i}>
          <select
            required
            value={item.productId}
            onChange={(e) => update(i, "productId", e.target.value)}
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.quantity} available ·{" "}
                {fmt(p.price_minor, currency)}
              </option>
            ))}
          </select>
          <input
            aria-label="Quantity"
            type="number"
            min="1"
            step="1"
            value={item.quantity}
            onChange={(e) => update(i, "quantity", e.target.value)}
          />
          <button
            type="button"
            className="icon"
            onClick={() => setItems(items.filter((_, j) => j !== i))}
            disabled={items.length === 1}
          >
            <X size={17} />
          </button>
        </div>
      ))}
      <button
        type="button"
        className="link-button"
        onClick={() =>
          setItems([
            ...items,
            { productId: products[0]?.id || "", quantity: 1 },
          ])
        }
      >
        + Add another item
      </button>
      <div className="order-total">
        <span>Order total</span>
        <strong>{fmt(total, currency)}</strong>
      </div>
      <div className="form-actions">
        <button className="primary" type="submit" disabled={!products.length}>
          Create draft
        </button>
      </div>
    </form>
  );
}
