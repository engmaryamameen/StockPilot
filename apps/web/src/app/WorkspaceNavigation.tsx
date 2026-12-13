import {
  Boxes,
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
} from "lucide-react";
import type { Me, Tab } from "../api/types";

export const workspaceNavigation = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "products", label: "Products", icon: Package },
  { key: "stock", label: "Stock history", icon: Boxes },
  { key: "orders", label: "Orders", icon: ShoppingBag },
  { key: "team", label: "Team", icon: Users },
] as const;

type Props = {
  me: Me;
  activeTab: Tab;
  lowStockCount: number;
  collapsed?: boolean;
  onNavigate: (tab: Tab) => void;
};

export function WorkspaceNavigation({
  me,
  activeTab,
  lowStockCount,
  collapsed = false,
  onNavigate,
}: Props) {
  return (
    <>
      <div className="shop-switch" title={collapsed ? me.shopName : undefined}>
        <span className="shop-avatar" aria-hidden="true">
          {me.shopName[0].toUpperCase()}
        </span>
        <div className={collapsed ? "sr-only" : "shop-details"}>
          <strong>{me.shopName}</strong>
          <small>
            {me.role === "owner" ? "Owner workspace" : "Staff workspace"}
          </small>
        </div>
      </div>
      <div className={collapsed ? "sr-only" : "nav-label"}>Workspace</div>
      <nav aria-label="Workspace">
        {workspaceNavigation
          .filter((item) => item.key !== "team" || me.role === "owner")
          .map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              className={`nav-item ${activeTab === key ? "active" : ""}`}
              aria-current={activeTab === key ? "page" : undefined}
              aria-label={
                key === "overview" && lowStockCount > 0
                  ? `${label}, ${lowStockCount} low stock alerts`
                  : label
              }
              onClick={() => onNavigate(key)}
            >
              <Icon size={20} aria-hidden="true" />
              <span className={collapsed ? "nav-tooltip" : "nav-text"}>
                {label}
              </span>
              {key === "overview" && lowStockCount > 0 && (
                <i
                  className={collapsed ? "nav-alert-dot" : "nav-count"}
                  aria-hidden="true"
                >
                  {!collapsed && lowStockCount}
                </i>
              )}
            </button>
          ))}
      </nav>
    </>
  );
}
