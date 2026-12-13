import { useEffect, useState } from "react";
import { api } from "../api/client";
import type { Page, Product } from "../api/types";
import { Field } from "./ui";
import { SelectControl } from "./SelectControl";

export function ProductSelect({
  label,
  value,
  products,
  onChange,
}: {
  label: string;
  value: Product | undefined;
  products: Product[];
  onChange: (product: Product) => void;
}) {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!search.trim()) {
      setResults([]);
      setError("");
      return;
    }
    let active = true;
    const timeout = window.setTimeout(() => {
      api<Page<Product>>(
        `/products?search=${encodeURIComponent(search.trim())}&pageSize=30`,
      )
        .then((page) => {
          if (active) {
            setResults(page.items);
            setError("");
          }
        })
        .catch(() => {
          if (active) setError("Product search is unavailable. Try again.");
        });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [search]);
  const options = search.trim() ? results : products;
  const visible =
    value && !options.some((product) => product.id === value.id)
      ? [value, ...options]
      : options;
  return (
    <div className="product-select">
      {products.length >= 30 && (
        <Field label="Search catalog">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, SKU, or category"
          />
        </Field>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <SelectControl
        label={label}
        required
        value={value?.id || ""}
        onChange={(id) => {
          const product = visible.find((item) => item.id === id);
          if (product) onChange(product);
        }}
        options={visible.map((product) => ({
          value: product.id,
          label: `${product.name} · ${product.quantity} available`,
        }))}
      />
      {search.trim() && !results.length && !error && (
        <p className="form-hint">
          No matching products on this page. Try another search.
        </p>
      )}
    </div>
  );
}
