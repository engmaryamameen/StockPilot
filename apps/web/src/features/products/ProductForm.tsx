import { useState } from "react";
import { Archive } from "lucide-react";
import type { Product } from "../../api/types";
import { Field } from "../../shared/ui";
import { priceStep, toMajorInput, toMinor } from "../../shared/currency";

const emptyProduct = {
  name: "",
  sku: "",
  category: "",
  priceMinor: "",
  costMinor: "",
  reorderThreshold: "0",
  barcode: "",
};

export function ProductForm({
  product,
  currency,
  onSave,
  onArchive,
}: {
  product: Product | null;
  currency: string;
  onSave: (v: unknown) => void;
  onArchive?: () => void;
}) {
  const [v, setV] = useState({
    ...emptyProduct,
    ...(product
      ? {
          name: product.name,
          sku: product.sku,
          category: product.category,
          priceMinor: toMajorInput(product.price_minor, currency),
          costMinor: toMajorInput(product.cost_minor, currency),
          reorderThreshold: String(product.reorder_threshold),
          barcode: product.barcode || "",
        }
      : {}),
  });
  const set = (k: string, val: string) => setV({ ...v, [k]: val });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({
          name: v.name,
          sku: v.sku,
          category: v.category,
          priceMinor: toMinor(v.priceMinor, currency),
          costMinor: toMinor(v.costMinor, currency),
          reorderThreshold: Number(v.reorderThreshold),
          barcode: v.barcode || null,
        });
      }}
    >
      <div className="form-grid">
        <Field label="Product name">
          <input
            required
            value={v.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder="e.g. USB-C cable"
          />
        </Field>
        <Field label="SKU">
          <input
            required
            value={v.sku}
            onChange={(e) => set("sku", e.target.value)}
            placeholder="e.g. CBL-001"
          />
        </Field>
        <Field label="Category">
          <input
            value={v.category}
            onChange={(e) => set("category", e.target.value)}
            placeholder="e.g. Accessories"
          />
        </Field>
        <Field label="Barcode (optional)">
          <input
            value={v.barcode}
            onChange={(e) => set("barcode", e.target.value)}
          />
        </Field>
        <Field label="Selling price">
          <input
            required
            type="number"
            min="0"
            step={priceStep(currency)}
            value={v.priceMinor}
            onChange={(e) => set("priceMinor", e.target.value)}
          />
        </Field>
        <Field label="Cost price">
          <input
            required
            type="number"
            min="0"
            step={priceStep(currency)}
            value={v.costMinor}
            onChange={(e) => set("costMinor", e.target.value)}
          />
        </Field>
        <Field label="Reorder at or below">
          <input
            required
            type="number"
            min="0"
            step="1"
            value={v.reorderThreshold}
            onChange={(e) => set("reorderThreshold", e.target.value)}
          />
        </Field>
      </div>
      <div className="form-actions">
        {onArchive && (
          <button type="button" className="danger-link" onClick={onArchive}>
            <Archive size={16} /> Archive
          </button>
        )}
        <button className="primary" type="submit">
          Save product
        </button>
      </div>
    </form>
  );
}
