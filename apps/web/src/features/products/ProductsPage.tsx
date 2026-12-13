import { Download, Package, Plus, Search } from "lucide-react";
import type { Me, Product } from "../../api/types";
import { fmt } from "../../shared/format";
import { Empty } from "../../shared/ui";
export function ProductsPage({
  me,
  products,
  search,
  onSearch,
  onExport,
  onAdd,
  onEdit,
  onHistory,
}: {
  me: Me;
  products: Product[];
  search: string;
  onSearch: (value: string) => void;
  onExport: () => void;
  onAdd: () => void;
  onEdit: (product: Product) => void;
  onHistory: (product: Product) => void;
}) {
  const filtered = products.filter((product) =>
    (product.name + " " + product.sku + " " + product.category)
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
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
              placeholder="Search by name, SKU, or category"
              value={search}
              onChange={(e) => onSearch(e.target.value)}
            />
          </div>
          <span className="count">{filtered.length} products</span>
        </div>
        {filtered.length ? (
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
                {filtered.map((p) => (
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
