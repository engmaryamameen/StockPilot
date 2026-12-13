import type { ReactNode } from "react";
import {
  Boxes,
  ChevronDown,
  CircleHelp,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShoppingBag,
  Users,
  X,
} from "lucide-react";
import type { Me, Tab } from "../api/types";

type Props = {
  me: Me;
  activeTab: Tab;
  lowStockCount: number;
  mobileNavOpen: boolean;
  onMobileNavChange: (open: boolean) => void;
  onNavigate: (tab: Tab) => void;
  onLogout: () => void;
  children: ReactNode;
};

const navigation = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "products", label: "Products", icon: Package },
  { key: "stock", label: "Stock history", icon: Boxes },
  { key: "orders", label: "Orders", icon: ShoppingBag },
  { key: "team", label: "Team", icon: Users },
] as const;

export function WorkspaceShell({
  me,
  activeTab,
  lowStockCount,
  mobileNavOpen,
  onMobileNavChange,
  onNavigate,
  onLogout,
  children,
}: Props) {
  const items = navigation.filter(
    (item) => item.key !== "team" || me.role === "owner",
  );
  const navigate = (tab: Tab) => {
    onNavigate(tab);
    onMobileNavChange(false);
  };
  return (
    <div className="shell">
      <aside className={`sidebar ${mobileNavOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <Boxes size={23} />
          </div>
          <span>
            Stock<span className="brand-accent">Pilot</span>
          </span>
          <button
            className="icon mobile-only"
            aria-label="Close navigation"
            onClick={() => onMobileNavChange(false)}
          >
            <X size={20} />
          </button>
        </div>
        <div className="shop-switch">
          <span className="shop-avatar">{me.shopName[0].toUpperCase()}</span>
          <div>
            <strong>{me.shopName}</strong>
            <small>
              {me.role === "owner" ? "Owner workspace" : "Staff workspace"}
            </small>
          </div>
          <ChevronDown size={16} />
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav aria-label="Workspace">
          {items.map(({ key, label, icon: Icon }) => (
            <button
              className={`nav-item ${activeTab === key ? "active" : ""}`}
              key={key}
              onClick={() => navigate(key)}
            >
              <Icon size={19} />
              <span>{label}</span>
              {key === "overview" && lowStockCount > 0 && (
                <i>{lowStockCount}</i>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help">
            <CircleHelp size={19} />
            <div>
              <strong>Need a hand?</strong>
              <small>Check the setup guide</small>
            </div>
          </div>
          <button className="profile" onClick={onLogout}>
            <span className="profile-avatar">{me.name[0].toUpperCase()}</span>
            <span>
              <strong>{me.name}</strong>
              <small>{me.role}</small>
            </span>
            <LogOut size={17} />
          </button>
        </div>
      </aside>
      {mobileNavOpen && (
        <div
          className="overlay mobile-only"
          onClick={() => onMobileNavChange(false)}
        />
      )}
      <main className="main">
        <header className="topbar">
          <button
            className="icon mobile-only"
            aria-label="Open navigation"
            onClick={() => onMobileNavChange(true)}
          >
            <Menu />
          </button>
          <div className="breadcrumb">
            Workspace <span>/</span>{" "}
            <strong>
              {items.find((item) => item.key === activeTab)?.label}
            </strong>
          </div>
          <div className="top-actions">
            <span className="today">
              {new Date().toLocaleDateString(undefined, {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}
            </span>
            <span className="top-avatar">{me.name[0].toUpperCase()}</span>
          </div>
        </header>
        <div className="content">{children}</div>
      </main>
    </div>
  );
}
