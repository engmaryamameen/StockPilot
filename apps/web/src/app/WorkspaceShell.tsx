import { useEffect, useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Boxes, Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import {
  WorkspaceNavigation,
  workspaceNavigation,
} from "./WorkspaceNavigation";
import type { Me, Tab } from "../api/types";
import { ProfileMenu } from "../shared/ProfileMenu";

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
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 801px)");
    const closeDrawer = () => {
      if (desktop.matches) onMobileNavChange(false);
    };
    desktop.addEventListener("change", closeDrawer);
    return () => desktop.removeEventListener("change", closeDrawer);
  }, [onMobileNavChange]);
  const items = workspaceNavigation.filter(
    (item) => item.key !== "team" || me.role === "owner",
  );
  const navigate = (tab: Tab) => {
    onNavigate(tab);
    onMobileNavChange(false);
  };
  return (
    <div className="shell">
      <aside
        className={`sidebar desktop-sidebar ${collapsed ? "sidebar-collapsed" : ""}`}
        id="desktop-navigation"
        aria-label="Main navigation"
      >
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">
            <Boxes size={23} />
          </div>
          <span className="brand-name">
            Stock<span className="brand-accent">Pilot</span>
          </span>
        </div>
        <div>
          <WorkspaceNavigation
            me={me}
            activeTab={activeTab}
            lowStockCount={lowStockCount}
            collapsed={collapsed}
            onExpand={() => setCollapsed(false)}
            onLogout={onLogout}
            onNavigate={navigate}
          />
        </div>
      </aside>
      <Dialog.Root open={mobileNavOpen} onOpenChange={onMobileNavChange}>
        <Dialog.Portal>
          <Dialog.Overlay className="navigation-backdrop" />
          <Dialog.Content
            className="sidebar mobile-sidebar"
            aria-describedby={undefined}
          >
            <Dialog.Title className="sr-only">
              Workspace navigation
            </Dialog.Title>
            <div className="brand">
              <div className="brand-icon" aria-hidden="true">
                <Boxes size={23} />
              </div>
              <span className="brand-name">
                Stock<span className="brand-accent">Pilot</span>
              </span>
              <Dialog.Close
                className="sidebar-close"
                aria-label="Close navigation"
              >
                <X size={20} />
              </Dialog.Close>
            </div>
            <WorkspaceNavigation
              me={me}
              activeTab={activeTab}
              lowStockCount={lowStockCount}
              onLogout={onLogout}
              onNavigate={navigate}
            />
          </Dialog.Content>
        </Dialog.Portal>
        <main className="main">
          <header className="topbar">
            <button
              className="icon desktop-navigation-toggle"
              aria-label={
                collapsed ? "Expand navigation" : "Collapse navigation"
              }
              aria-expanded={!collapsed}
              aria-controls="desktop-navigation"
              onClick={() => setCollapsed((value) => !value)}
            >
              {collapsed ? (
                <PanelLeftOpen size={20} />
              ) : (
                <PanelLeftClose size={20} />
              )}
            </button>
            <Dialog.Trigger asChild>
              <button
                className="icon mobile-only"
                id="mobile-navigation-trigger"
                aria-label="Open navigation"
                aria-expanded={mobileNavOpen}
                onClick={() => onMobileNavChange(true)}
              >
                <Menu />
              </button>
            </Dialog.Trigger>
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
              <ProfileMenu me={me} onLogout={onLogout} />
            </div>
          </header>
          <div className="content">{children}</div>
        </main>
      </Dialog.Root>
    </div>
  );
}
