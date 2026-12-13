import { useState } from "react";
import { Archive } from "lucide-react";
import type { Product } from "../../api/types";
import { Field } from "../../shared/ui";
import { priceStep, toMajorInput, toMinor } from "../../shared/currency";

const emptyProduct = {
  name: "",
  sku: "",
  barcode: "",
  category: "",
  brand: "",
  description: "",
  unit: "piece",
  supplier: "",
  storageLocation: "",
  priceMinor: "",
  costMinor: "",
  reorderThreshold: "0",
  initialQuantity: "0",
};

export function ProductForm({
  product,
  currency,
  onSave,
  onArchive,
}: {
  product: Product | null;
  currency: string;
  onSave: (v: { name: string; [key: string]: unknown }) => void;
  onArchive?: () => void;
}) {
  const [v, setV] = useState({
    ...emptyProduct,
    ...(product
      ? {
          name: product.name,
          sku: product.sku,
          barcode: product.barcode || "",
          category: product.category,
          brand: product.brand ?? "",
          description: product.description ?? "",
          unit: product.unit ?? "piece",
          supplier: product.supplier ?? "",
          storageLocation: product.storage_location ?? "",
          priceMinor: toMajorInput(product.price_minor, currency),
          costMinor: toMajorInput(product.cost_minor, currency),
          reorderThreshold: String(product.reorder_threshold),
        }
      : {}),
  });
  const set = (key: keyof typeof emptyProduct, value: string) =>
    setV((current) => ({ ...current, [key]: value }));

  return (
    <form
      className="product-form"
      onSubmit={(event) => {
        event.preventDefault();
        onSave({
          name: v.name,
          sku: v.sku,
          barcode: v.barcode || null,
          category: v.category,
          brand: v.brand,
          description: v.description,
          unit: v.unit,
          supplier: v.supplier,
          storageLocation: v.storageLocation,
          priceMinor: toMinor(v.priceMinor, currency),
          costMinor: toMinor(v.costMinor, currency),
          reorderThreshold: Number(v.reorderThreshold),
          ...(!product ? { initialQuantity: Number(v.initialQuantity) } : {}),
        });
      }}
    >
      <section
        className="form-section"
        aria-labelledby="product-details-heading"
      >
        <div className="form-section-heading">
          <h3 id="product-details-heading">Product details</h3>
          <p>Identify this item in your catalog and at checkout.</p>
        </div>
        <div className="form-grid">
          <Field label="Product name">
            <input
              required
              maxLength={120}
              autoComplete="off"
              value={v.name}
              onChange={(event) => set("name", event.target.value)}
              placeholder="e.g. USB-C cable"
            />
          </Field>
          <Field label="SKU">
            <input
              required
              maxLength={80}
              autoComplete="off"
              value={v.sku}
              onChange={(event) => set("sku", event.target.value)}
              placeholder="e.g. CBL-001"
            />
          </Field>
          <Field label="Barcode (optional)">
            <input
              maxLength={80}
              value={v.barcode}
              onChange={(event) => set("barcode", event.target.value)}
              placeholder="Scan or enter a barcode"
            />
          </Field>
          <Field label="Category (optional)">
            <input
              maxLength={80}
              value={v.category}
              onChange={(event) => set("category", event.target.value)}
              placeholder="e.g. Accessories"
            />
          </Field>
          <Field label="Brand (optional)">
            <input
              maxLength={80}
              value={v.brand}
              onChange={(event) => set("brand", event.target.value)}
              placeholder="e.g. Acme"
            />
          </Field>
          <Field label="Unit">
            <input
              required
              maxLength={40}
              value={v.unit}
              onChange={(event) => set("unit", event.target.value)}
              placeholder="e.g. piece, box, pack"
            />
          </Field>
        </div>
        <Field label="Description (optional)">
          <textarea
            maxLength={1000}
            value={v.description}
            onChange={(event) => set("description", event.target.value)}
            placeholder="Details that help your team identify this product"
          />
        </Field>
      </section>

      <section
        className="form-section"
        aria-labelledby="product-pricing-heading"
      >
        <div className="form-section-heading">
          <h3 id="product-pricing-heading">Pricing</h3>
          <p>
            Enter amounts in {currency} for one {v.unit || "unit"}.
          </p>
        </div>
        <div className="form-grid">
          <Field label={`Selling price (${currency})`}>
            <input
              required
              type="number"
              min="0"
              step={priceStep(currency)}
              value={v.priceMinor}
              onChange={(event) => set("priceMinor", event.target.value)}
              placeholder="0.00"
            />
          </Field>
          <Field label={`Cost price (${currency})`}>
            <input
              required
              type="number"
              min="0"
              step={priceStep(currency)}
              value={v.costMinor}
              onChange={(event) => set("costMinor", event.target.value)}
              placeholder="0.00"
            />
          </Field>
        </div>
      </section>

      <section className="form-section" aria-labelledby="product-stock-heading">
        <div className="form-section-heading">
          <h3 id="product-stock-heading">Stock & sourcing</h3>
          <p>Set a reorder point and keep the source and shelf easy to find.</p>
        </div>
        <div className="form-grid">
          {!product && (
            <Field label="Opening stock">
              <input
                required
                type="number"
                min="0"
                max="1000000"
                step="1"
                value={v.initialQuantity}
                onChange={(event) => set("initialQuantity", event.target.value)}
              />
            </Field>
          )}
          <Field label="Reorder at or below">
            <input
              required
              type="number"
              min="0"
              max="1000000"
              step="1"
              value={v.reorderThreshold}
              onChange={(event) => set("reorderThreshold", event.target.value)}
            />
          </Field>
          <Field label="Supplier (optional)">
            <input
              maxLength={120}
              value={v.supplier}
              onChange={(event) => set("supplier", event.target.value)}
              placeholder="Who do you buy it from?"
            />
          </Field>
          <Field label="Storage location (optional)">
            <input
              maxLength={120}
              value={v.storageLocation}
              onChange={(event) => set("storageLocation", event.target.value)}
              placeholder="e.g. Aisle 2, shelf B"
            />
          </Field>
        </div>
        {product && (
          <p className="form-hint">
            Current stock: {product.quantity} {product.unit || "units"}. Use
            Record stock change to adjust quantity and keep its history. The
            unit cannot change after stock activity.
          </p>
        )}
      </section>

      <div className="form-actions">
        {onArchive && (
          <button type="button" className="danger-link" onClick={onArchive}>
            <Archive size={16} /> Archive
          </button>
        )}
        <button className="primary" type="submit">
          {product ? "Save changes" : "Add product"}
        </button>
      </div>
    </form>
  );
}
