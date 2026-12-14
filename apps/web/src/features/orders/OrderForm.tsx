import { useId, useState } from "react";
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
  const formId = useId();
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
  const quantityError = (item: (typeof items)[number]) => {
    if (!item.product) return "";
    if (!Number.isInteger(item.quantity) || item.quantity < 1)
      return "Enter a whole number of at least 1.";
    if (item.quantity > item.product.quantity)
      return `Only ${item.product.quantity} available. Reduce the quantity or receive more stock.`;
    return "";
  };
  const invalid = items.some((item) => !item.product || quantityError(item));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (invalid) return;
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
          <div className="order-item-main">
            <ProductSelect
              label={`Product ${i + 1}`}
              value={item.product}
              products={products}
              onChange={(product) => update(i, { product })}
            />
            <input
              aria-label={`Quantity for item ${i + 1}`}
              aria-invalid={Boolean(quantityError(item))}
              aria-describedby={
                quantityError(item) ? `${formId}-quantity-${i}` : undefined
              }
              type="number"
              min="1"
              max={item.product?.quantity}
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
          {quantityError(item) && (
            <p
              className="form-error order-quantity-error"
              id={`${formId}-quantity-${i}`}
            >
              {quantityError(item)}
            </p>
          )}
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
          disabled={!products.length || invalid}
        >
          Create draft
        </button>
      </div>
    </form>
  );
}
