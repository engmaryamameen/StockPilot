import { useState } from "react";
import { X } from "lucide-react";
import type { Product } from "../../api/types";
import { fmt } from "../../shared/format";
import { Field } from "../../shared/ui";
import { ProductSelect } from "../../shared/ProductSelect";

export function OrderForm({
  products,
  currency,
  onSave,
}: {
  products: Product[];
  currency: string;
  onSave: (v: unknown) => void;
}) {
  const [customerName, setCustomer] = useState(""),
    [items, setItems] = useState([
      { product: products[0] as Product | undefined, quantity: 1 },
    ]);
  const update = (index: number, value: Partial<(typeof items)[number]>) =>
    setItems(
      items.map((item, i) => (i === index ? { ...item, ...value } : item)),
    );
  const total = items.reduce(
    (sum, i) => sum + (i.product?.price_minor || 0) * i.quantity,
    0,
  );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({
          customerName,
          items: items.map((item) => ({
            productId: item.product?.id,
            quantity: item.quantity,
          })),
        });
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
          <ProductSelect
            label={`Product ${i + 1}`}
            value={item.product}
            products={products}
            onChange={(product) => update(i, { product })}
          />
          <input
            aria-label={`Quantity for item ${i + 1}`}
            type="number"
            min="1"
            step="1"
            value={item.quantity}
            onChange={(e) => update(i, { quantity: Number(e.target.value) })}
          />
          <button
            type="button"
            className="icon"
            aria-label={`Remove item ${i + 1}`}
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
          setItems([...items, { product: undefined, quantity: 1 }])
        }
      >
        + Add another item
      </button>
      <div className="order-total">
        <span>Order total</span>
        <strong>{fmt(total, currency)}</strong>
      </div>
      <div className="form-actions">
        <button
          className="primary"
          type="submit"
          disabled={!products.length || items.some((item) => !item.product)}
        >
          Create draft
        </button>
      </div>
    </form>
  );
}
