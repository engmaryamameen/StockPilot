import { useState } from "react";
import { Boxes, LayoutDashboard } from "lucide-react";
import { BasketIcon, ProductsIcon, TeamIcon } from "../shared/icons";
import { ProfileMenu } from "../shared/ProfileMenu";
import type { Me, Tab } from "../api/types";
import { canOpenTab } from "../shared/permissions";

export const workspaceNavigation = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "products", label: "Products", icon: ProductsIcon },
  { key: "stock", label: "Stock history", icon: Boxes },
  { key: "orders", label: "Orders", icon: BasketIcon },
  { key: "team", label: "Team", icon: TeamIcon },
] as const;

type Props = {
  me: Me;
  activeTab: Tab;
  lowStockCount: number;
  collapsed?: boolean;
  onNavigate: (tab: Tab) => void;
  onLogout: () => void;
  onExpand?: () => void;
};

export function WorkspaceNavigation({
  me,
  activeTab,
  lowStockCount,
  collapsed = false,
  onNavigate,
  onLogout,
  onExpand,
}: Props) {
  const [dismissedTooltip, setDismissedTooltip] = useState<Tab | null>(null);
  return (
    <>
      <ProfileMenu
        me={me}
        onLogout={onLogout}
        variant="workspace"
        collapsed={collapsed}
        onExpand={onExpand}
        onProfile={() => onNavigate("profile")}
      />
      <div className="nav-label">Workspace</div>
      <nav aria-label="Workspace">
        {workspaceNavigation
          .filter((item) => canOpenTab(me, item.key))
          .map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              data-tooltip-dismissed={dismissedTooltip === key}
              onMouseEnter={() => setDismissedTooltip(null)}
              onFocus={() => setDismissedTooltip(null)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setDismissedTooltip(key);
              }}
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
              <span className="nav-text">{label}</span>
              {collapsed && (
                <span className="nav-tooltip" aria-hidden="true">
                  {label}
                </span>
              )}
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
