import { Download, Plus } from "lucide-react";
import { ProductsIcon } from "../../shared/icons";
import type { Me, Page, Product } from "../../api/types";
import { fmt } from "../../shared/format";
import { Empty } from "../../shared/ui";
import { Pagination, pageRowNumber } from "../../shared/Pagination";
import { can } from "../../shared/permissions";
export function ProductsPage({
  me,
  products,
  pagination,
  search,
  pending,
  onClearSearch,
  onPageChange,
  onExport,
  onAdd,
  onEdit,
  onHistory,
}: {
  me: Me;
  products: Product[];
  pagination: Page<Product>;
  search: string;
  pending: boolean;
  onClearSearch: () => void;
  onPageChange: (page: number) => void;
  onExport: () => void;
  onAdd: () => void;
  onEdit: (product: Product) => void;
  onHistory: (product: Product) => void;
}) {
  return (
    <>
      <div className="page-heading products-heading">
        <div>
          <div className="eyebrow">INVENTORY CATALOG</div>
          <div className="products-title">
            <h1>Products</h1>
            <span className="products-total" aria-live="polite">
              {pending
                ? "Searching…"
                : `(${pagination.total} ${pagination.total === 1 ? "product" : "products"})`}
            </span>
          </div>
          <p>Keep your products and reorder levels up to date.</p>
        </div>
        <div className="heading-actions">
          {me.role === "owner" && (
            <button className="secondary" onClick={() => onExport()}>
              <Download size={17} /> Export CSV
            </button>
          )}
          {can(me, "products.manage") && (
            <button className="primary" onClick={onAdd}>
              <Plus size={18} /> Add product
            </button>
          )}
        </div>
      </div>
      <div className="card table-card">
        {(search || pending) && (
          <div className="toolbar product-results-toolbar">
            <span className="count">
              {pending ? "Searching products…" : `Results for “${search}”`}
            </span>
            {search && (
              <button className="text-button" onClick={onClearSearch}>
                Clear search
              </button>
            )}
          </div>
        )}
        {pending ? (
          <div className="product-search-pending" role="status">
            Finding matching products…
          </div>
        ) : products.length ? (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th className="row-number" scope="col">
                      No.
                    </th>
                    <th>PRODUCT</th>
                    <th>SKU</th>
                    <th>CATEGORY</th>
                    <th>PRICE</th>
                    <th>IN STOCK</th>
                    <th>STATUS</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p, index) => (
                    <tr key={p.id}>
                      <td className="row-number">
                        {pageRowNumber(pagination, index)}
                      </td>
                      <td>
                        <div className="table-product">
                          <span className="product-icon">
                            <ProductsIcon size={17} />
                          </span>
                          <strong>{p.name}</strong>
                        </div>
                      </td>
                      <td>{p.sku}</td>
                      <td>{p.category || "—"}</td>
                      <td>{fmt(p.price_minor, me.currency)}</td>
                      <td>
                        <strong>{p.quantity}</strong>
                      </td>
                      <td>
                        {p.quantity <= p.reorder_threshold ? (
                          <span className="low-pill">Low stock</span>
                        ) : (
                          <span className="good-pill">In stock</span>
                        )}
                      </td>
                      <td>
                        <div className="row-actions">
                          {can(me, "stock.view") && (
                            <button onClick={() => onHistory(p)}>
                              History
                            </button>
                          )}
                          {can(me, "products.manage") && (
                            <button onClick={() => onEdit(p)}>Edit</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mobile-cards">
              {products.map((p) => (
                <article className="mobile-record" key={p.id}>
                  <div className="record-title">
                    <span className="product-icon">
                      <ProductsIcon size={19} />
                    </span>
                    <div>
                      <strong>{p.name}</strong>
                      <small>
                        {p.sku} · {p.category || "Uncategorized"}
                      </small>
                    </div>
                  </div>
                  <div className="record-details">
                    <div>
                      <small>Price</small>
                      <strong>{fmt(p.price_minor, me.currency)}</strong>
                    </div>
                    <div>
                      <small>Available</small>
                      <strong>{p.quantity}</strong>
                    </div>
                    <div>
                      {p.quantity <= p.reorder_threshold ? (
                        <span className="low-pill">Low stock</span>
                      ) : (
                        <span className="good-pill">In stock</span>
                      )}
                    </div>
                  </div>
                  <div className="record-actions">
                    {can(me, "stock.view") && (
                      <button
                        className="secondary"
                        onClick={() => onHistory(p)}
                      >
                        Stock history
                      </button>
                    )}
                    {can(me, "products.manage") && (
                      <button className="secondary" onClick={() => onEdit(p)}>
                        Edit product
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
            <Pagination result={pagination} onPageChange={onPageChange} />
          </>
        ) : (
          <Empty
            icon={<ProductsIcon />}
            title={search ? "No products match" : "No products yet"}
            text={
              search
                ? "Try a different search."
                : "Add a product to start tracking stock."
            }
          />
        )}
      </div>
    </>
  );
}
