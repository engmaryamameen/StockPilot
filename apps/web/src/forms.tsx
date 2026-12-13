import { useState } from "react";
import { Archive, X } from "lucide-react";
import type { Product } from "./lib";
import { fmt } from "./lib";
import { Field } from "./components";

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
  onSave,
  onArchive,
}: {
  product: Product | null;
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
          priceMinor: String(product.price_minor / 100),
          costMinor: String(product.cost_minor / 100),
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
          priceMinor: Math.round(Number(v.priceMinor) * 100),
          costMinor: Math.round(Number(v.costMinor) * 100),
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
            step="0.01"
            value={v.priceMinor}
            onChange={(e) => set("priceMinor", e.target.value)}
          />
        </Field>
        <Field label="Cost price">
          <input
            required
            type="number"
            min="0"
            step="0.01"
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
export function InviteForm({ onSave }: { onSave: (v: unknown) => void }) {
  const [email, setEmail] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ email });
      }}
    >
      <p className="form-help">
        Create a link you can share with a staff member. The link expires in 7
        days.
      </p>
      <Field label="Staff email">
        <input
          required
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="staff@example.com"
        />
      </Field>
      <div className="form-actions">
        <button className="primary" type="submit">
          Create and copy invite link
        </button>
      </div>
    </form>
  );
}
