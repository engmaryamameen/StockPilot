import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowRight,
  Boxes,
  Command,
  LayoutDashboard,
  Search,
  SearchX,
  UserRound,
  X,
} from "lucide-react";
import { api } from "../api/client";
import { BasketIcon, ProductsIcon, TeamIcon } from "./icons";
import type { Me, Order, Page, Product, StaffMember, Tab } from "../api/types";
import { can, canOpenTab } from "./permissions";

const destinations = [
  {
    tab: "overview",
    label: "Overview",
    hint: "Dashboard, sales and low stock alerts",
    icon: LayoutDashboard,
  },
  {
    tab: "products",
    label: "Products",
    hint: "Catalog, prices, stock and SKU",
    icon: ProductsIcon,
  },
  {
    tab: "stock",
    label: "Stock history",
    hint: "Inventory movements and receiving",
    icon: Boxes,
  },
  {
    tab: "orders",
    label: "Orders",
    hint: "Customer orders, drafts and sales",
    icon: BasketIcon,
  },
  {
    tab: "team",
    label: "Team",
    hint: "Staff, people and invitations",
    icon: TeamIcon,
  },
  {
    tab: "profile",
    label: "Your profile",
    hint: "Photo, personal details and account security",
    icon: UserRound,
  },
] as const;

type Props = {
  me: Me;
  onNavigate: (tab: Tab) => void;
  onProductSearch: (query: string) => void;
  onOrderSearch: (query: string) => void;
  staff: StaffMember[];
};

function SearchResultSkeleton({ label }: { label: string }) {
  return (
    <section className="workspace-search-skeleton" aria-hidden="true">
      <h3>{label}</h3>
      {[0, 1].map((item) => (
        <div className="workspace-search-result" key={item}>
          <span className="search-result-icon skeleton" />
          <span className="search-skeleton-copy">
            <span className="skeleton" />
            <span className="skeleton" />
          </span>
        </div>
      ))}
    </section>
  );
}

export function WorkspaceSearch({
  me,
  onNavigate,
  onProductSearch,
  onOrderSearch,
  staff,
}: Props) {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [resultsFor, setResultsFor] = useState("");
  const [searching, setSearching] = useState(false);
  const [failed, setFailed] = useState(false);
  const term = query.trim();
  const normalizedTerm = term.toLocaleLowerCase();
  const visibleProducts =
    resultsFor === term
      ? products.filter((product) =>
          `${product.name} ${product.sku} ${product.category}`
            .toLocaleLowerCase()
            .includes(normalizedTerm),
        )
      : [];
  const visibleOrders =
    resultsFor === term
      ? orders.filter((order) =>
          `${order.reference} ${order.customer_name || ""}`
            .toLocaleLowerCase()
            .includes(normalizedTerm),
        )
      : [];
  const waitingForResults = Boolean(term) && resultsFor !== term;
  const people =
    me.role === "owner" && term
      ? staff.filter((person) =>
          `${person.name} ${person.email}`
            .toLowerCase()
            .includes(term.toLowerCase()),
        )
      : [];
  const pages = destinations.filter(
    (page) =>
      canOpenTab(me, page.tab) &&
      (!term ||
        `${page.label} ${page.hint}`
          .toLowerCase()
          .includes(term.toLowerCase())),
  );
  const noMatches =
    Boolean(term) &&
    !waitingForResults &&
    !searching &&
    !failed &&
    pages.length === 0 &&
    visibleProducts.length === 0 &&
    visibleOrders.length === 0 &&
    people.length === 0;

  useEffect(() => {
    const openWithShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", openWithShortcut);
    return () => window.removeEventListener("keydown", openWithShortcut);
  }, []);

  useEffect(() => {
    if (!open || !term) {
      setProducts([]);
      setOrders([]);
      setResultsFor("");
      setSearching(false);
      setFailed(false);
      return;
    }
    const controller = new AbortController();
    setProducts([]);
    setOrders([]);
    setSearching(true);
    setFailed(false);
    const timer = window.setTimeout(() => {
      void Promise.all([
        can(me, "products.view")
          ? api<Page<Product>>(
              `/products?search=${encodeURIComponent(term)}&pageSize=5`,
              { signal: controller.signal },
            )
          : Promise.resolve({ items: [] as Product[] }),
        can(me, "orders.view")
          ? api<Page<Order>>(
              `/orders?search=${encodeURIComponent(term)}&pageSize=5`,
              { signal: controller.signal },
            )
          : Promise.resolve({ items: [] as Order[] }),
      ])
        .then(([productPage, orderPage]) => {
          if (controller.signal.aborted) return;
          setProducts(productPage.items);
          setOrders(orderPage.items);
          setResultsFor(term);
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          setProducts([]);
          setOrders([]);
          setResultsFor(term);
          setFailed(true);
          console.error("Workspace search failed", error);
        })
        .finally(() => {
          if (!controller.signal.aborted) setSearching(false);
        });
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, term, me]);

  function close() {
    setOpen(false);
    setQuery("");
  }

  function goTo(tab: Tab) {
    if (tab === "products") onProductSearch("");
    else if (tab === "orders") onOrderSearch("");
    else onNavigate(tab);
    close();
  }

  function showProducts(queryValue = term) {
    onProductSearch(queryValue);
    close();
  }

  function showOrders(queryValue = term) {
    onOrderSearch(queryValue);
    close();
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => (next ? setOpen(true) : close())}
    >
      <Dialog.Trigger asChild>
        <button className="topbar-search-trigger" aria-label="Search workspace">
          <Search size={18} aria-hidden="true" />
          <span>Search your workspace</span>
          <span className="search-shortcut" aria-hidden="true">
            <Command size={12} /> K
          </span>
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="modal-backdrop workspace-search-backdrop" />
        <Dialog.Content
          className="workspace-search-panel"
          aria-describedby="workspace-search-description"
        >
          <Dialog.Title className="sr-only">Search your workspace</Dialog.Title>
          <p id="workspace-search-description" className="sr-only">
            Find pages, products, orders, and team members.
          </p>
          <div className="workspace-search-input-wrap">
            <Search size={21} aria-hidden="true" />
            <input
              ref={searchInputRef}
              autoFocus
              aria-label="Search workspace"
              placeholder="Search pages, products, orders, or team…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                if (pages.length) goTo(pages[0].tab);
                else if (visibleOrders.length)
                  showOrders(visibleOrders[0].reference);
                else if (visibleProducts.length)
                  showProducts(visibleProducts[0].name);
              }}
            />
            <Dialog.Close
              className="icon workspace-search-close"
              aria-label="Close search"
            >
              <X size={19} />
            </Dialog.Close>
          </div>
          <div
            className={`workspace-search-results${noMatches ? " is-empty" : ""}`}
          >
            {pages.length > 0 && (
              <section aria-label="Pages">
                <h3>Pages</h3>
                {pages.map(({ tab, label, hint, icon: Icon }) => (
                  <button
                    key={tab}
                    className="workspace-search-result"
                    onClick={() => goTo(tab)}
                  >
                    <span className="search-result-icon">
                      <Icon size={18} />
                    </span>
                    <span>
                      <strong>{label}</strong>
                      <small>{hint}</small>
                    </span>
                    <ArrowRight
                      size={16}
                      className="search-result-arrow"
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </section>
            )}
            {term && visibleProducts.length > 0 && (
              <section aria-label="Products">
                <h3>Products</h3>
                {visibleProducts.map((product) => (
                  <button
                    key={product.id}
                    className="workspace-search-result"
                    onClick={() => showProducts(product.name)}
                  >
                    <span className="search-result-icon">
                      <ProductsIcon size={18} />
                    </span>
                    <span>
                      <strong>{product.name}</strong>
                      <small>
                        {product.sku} · {product.quantity} in stock
                      </small>
                    </span>
                    <ArrowRight
                      size={16}
                      className="search-result-arrow"
                      aria-hidden="true"
                    />
                  </button>
                ))}
                <button
                  className="workspace-search-result search-all-result"
                  onClick={() => showProducts()}
                >
                  <span className="search-result-icon">
                    <Search size={18} />
                  </span>
                  <span>
                    <strong>Search all products for “{term}”</strong>
                    <small>Open the full catalog results</small>
                  </span>
                  <ArrowRight
                    size={16}
                    className="search-result-arrow"
                    aria-hidden="true"
                  />
                </button>
              </section>
            )}
            {term && visibleOrders.length > 0 && (
              <section aria-label="Orders">
                <h3>Orders</h3>
                {visibleOrders.map((order) => (
                  <button
                    key={order.id}
                    className="workspace-search-result"
                    onClick={() => showOrders(order.reference)}
                  >
                    <span className="search-result-icon">
                      <BasketIcon size={18} />
                    </span>
                    <span>
                      <strong>{order.reference}</strong>
                      <small>
                        {order.customer_name || "Walk-in customer"} ·{" "}
                        {order.status}
                      </small>
                    </span>
                    <ArrowRight
                      size={16}
                      className="search-result-arrow"
                      aria-hidden="true"
                    />
                  </button>
                ))}
                <button
                  className="workspace-search-result search-all-result"
                  onClick={() => showOrders()}
                >
                  <span className="search-result-icon">
                    <Search size={18} />
                  </span>
                  <span>
                    <strong>Search all orders for “{term}”</strong>
                    <small>Open order results</small>
                  </span>
                  <ArrowRight
                    size={16}
                    className="search-result-arrow"
                    aria-hidden="true"
                  />
                </button>
              </section>
            )}
            {people.length > 0 && (
              <section aria-label="Team">
                <h3>Team</h3>
                {people.map((person) => (
                  <button
                    key={person.id}
                    className="workspace-search-result"
                    onClick={() => goTo("team")}
                  >
                    <span className="search-result-icon">
                      <TeamIcon size={18} />
                    </span>
                    <span>
                      <strong>{person.name}</strong>
                      <small>{person.email}</small>
                    </span>
                    <ArrowRight
                      size={16}
                      className="search-result-arrow"
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </section>
            )}
            {(waitingForResults || searching) && !failed && (
              <>
                <p className="sr-only" role="status">
                  Searching workspace…
                </p>
                {can(me, "products.view") && (
                  <SearchResultSkeleton label="Products" />
                )}
                {can(me, "orders.view") && (
                  <SearchResultSkeleton label="Orders" />
                )}
              </>
            )}
            {failed && (
              <p className="workspace-search-status" role="status">
                Product and order matches are temporarily unavailable.
              </p>
            )}
            {noMatches && (
              <div className="workspace-search-empty" role="status">
                <span className="search-empty-icon" aria-hidden="true">
                  <SearchX size={26} strokeWidth={1.7} />
                </span>
                <h3>No results for “{term}”</h3>
                <p>
                  Try a page, product name, SKU, order reference, or team
                  member.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    searchInputRef.current?.focus();
                  }}
                >
                  Clear search
                </button>
              </div>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
