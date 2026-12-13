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
