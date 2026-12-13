import { useState } from "react";
import type { Product } from "../../api/types";
import { Field } from "../../shared/ui";
import { SelectControl } from "../../shared/SelectControl";
import { ProductSelect } from "../../shared/ProductSelect";

export function StockForm({
  products,
  onSave,
}: {
  products: Product[];
  onSave: (v: unknown) => void;
}) {
  const [product, setProduct] = useState<Product | undefined>(products[0]),
    [kind, setKind] = useState("received"),
    [quantity, setQuantity] = useState("1"),
    [direction, setDirection] = useState("increase"),
    [reason, setReason] = useState("");
  const removesStock =
    kind === "sale" ||
    kind === "damaged" ||
    (kind === "correction" && direction === "decrease");
  const change = Math.max(0, Number(quantity) || 0);
  const nextQuantity =
    (product?.quantity || 0) + (removesStock ? -change : change);
  return (
    <form
      className="stock-change-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({
          productId: product?.id,
          kind,
          quantity: Number(quantity),
          direction,
          reason,
        });
      }}
    >
      <p className="stock-form-intro">
        Record why the quantity changed. Every entry appears in stock history.
      </p>
      <ProductSelect
        label="Product"
        value={product}
        products={products}
        onChange={setProduct}
      />
      <div className="form-grid">
        <SelectControl
          label="Change type"
          value={kind}
          onChange={setKind}
          options={[
            { value: "received", label: "Received from supplier" },
            { value: "sale", label: "Direct sale" },
            { value: "return", label: "Customer return" },
            { value: "damaged", label: "Damaged item" },
            { value: "correction", label: "Manual correction" },
          ]}
        />
        <Field label="Quantity">
          <input
            required
            type="number"
            min="1"
            max="1000000"
            step="1"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </Field>
      </div>
      {kind === "correction" && (
        <SelectControl
          label="Direction"
          value={direction}
          onChange={setDirection}
          options={[
            { value: "increase", label: "Increase" },
            { value: "decrease", label: "Decrease" },
          ]}
        />
      )}
      <div className="stock-preview" aria-live="polite">
        <div>
          <span>Available now</span>
          <strong>{product?.quantity ?? "—"}</strong>
        </div>
        <span className="stock-preview-arrow" aria-hidden="true">
          →
        </span>
        <div>
          <span>After this change</span>
          <strong className={nextQuantity < 0 ? "stock-preview-error" : ""}>
            {product && change > 0 ? nextQuantity : "—"}
          </strong>
        </div>
        <small>{product?.unit || "units"}</small>
      </div>
      {nextQuantity < 0 && (
        <p className="form-error" role="alert">
          Only {product?.quantity ?? 0} {product?.unit || "units"} available.
          Reduce the quantity or choose another change type.
        </p>
      )}
      <Field label="Reason or supplier note">
        <textarea
          required
          maxLength={500}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={
            kind === "received"
              ? "e.g. Delivery from supplier"
              : "Why did this stock change?"
          }
        />
      </Field>
      <div className="form-actions">
        <button
          className="primary"
          type="submit"
          disabled={!product || nextQuantity < 0}
        >
          Record change
        </button>
      </div>
    </form>
  );
}
