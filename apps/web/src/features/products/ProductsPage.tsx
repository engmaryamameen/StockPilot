import { Download, Package, Plus, Search } from "lucide-react";
import type { Me, Page, Product } from "../../api/types";
import { fmt } from "../../shared/format";
import { Empty } from "../../shared/ui";
import { Pagination } from "../../shared/Pagination";
export function ProductsPage({
  me,
  products,
  pagination,
  search,
  onSearch,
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
  onSearch: (value: string) => void;
  onPageChange: (page: number) => void;
  onExport: () => void;
  onAdd: () => void;
  onEdit: (product: Product) => void;
  onHistory: (product: Product) => void;
}) {
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">INVENTORY CATALOG</div>
          <h1>Products</h1>
          <p>Keep your products and reorder levels up to date.</p>
        </div>
        <div className="heading-actions">
          {me.role === "owner" && (
            <button className="secondary" onClick={() => onExport()}>
              <Download size={17} /> Export CSV
            </button>
          )}
          <button className="primary" onClick={onAdd}>
            <Plus size={18} /> Add product
          </button>
        </div>
      </div>
      <div className="card table-card">
        <div className="toolbar">
          <div className="search">
            <Search size={18} />
            <input
              aria-label="Search products"
              placeholder="Search by name, SKU, or category"
              value={search}
              onChange={(e) => onSearch(e.target.value)}
            />
          </div>
          <span className="count">{pagination.total} products</span>
        </div>
        {products.length ? (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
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
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div className="table-product">
                          <span className="product-icon">
                            <Package size={17} />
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
                          <button onClick={() => onHistory(p)}>History</button>
                          <button onClick={() => onEdit(p)}>Edit</button>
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
                      <Package size={19} />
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
                    <button className="secondary" onClick={() => onHistory(p)}>
                      Stock history
                    </button>
                    <button className="secondary" onClick={() => onEdit(p)}>
                      Edit product
                    </button>
                  </div>
                </article>
              ))}
            </div>
            <Pagination result={pagination} onPageChange={onPageChange} />
          </>
        ) : (
          <Empty
            icon={<Package />}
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
