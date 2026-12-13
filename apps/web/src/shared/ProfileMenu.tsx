import { useEffect, useId, useRef, useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { ChevronDown, LogOut, UserRound } from "lucide-react";
import type { Me } from "../api/types";
import { Modal } from "./ui";

export function ProfileMenu({
  me,
  onLogout,
  variant = "account",
  collapsed = false,
  onExpand,
}: {
  me: Me;
  onLogout: () => void;
  variant?: "account" | "workspace";
  collapsed?: boolean;
  onExpand?: () => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const [profileOpen, setProfileOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (collapsed) setExpanded(false);
  }, [collapsed]);
  return (
    <>
      {variant === "workspace" ? (
        <div className="sidebar-profile">
          <button
            ref={trigger}
            className="shop-switch shop-menu-trigger"
            aria-label={`Shop and profile menu for ${me.shopName}`}
            aria-expanded={expanded}
            aria-controls={panelId}
            onClick={() => {
              if (collapsed) onExpand?.();
              setExpanded(!expanded);
            }}
          >
            <span className="shop-avatar" aria-hidden="true">
              {me.shopName[0].toUpperCase()}
            </span>
            <span className="shop-details">
              <strong>{me.shopName}</strong>
              <small>
                {me.role === "owner" ? "Owner workspace" : "Staff workspace"}
              </small>
            </span>
            {!collapsed && (
              <ChevronDown
                className="profile-chevron"
                size={16}
                aria-hidden="true"
              />
            )}
          </button>
          <div
            id={panelId}
            className="sidebar-profile-panel"
            data-expanded={expanded}
            inert={!expanded}
            aria-hidden={!expanded}
          >
            <div className="sidebar-profile-options">
              <button onClick={() => setProfileOpen(true)}>
                <UserRound size={17} /> Your profile
              </button>
              <button className="sign-out-action" onClick={onLogout}>
                <LogOut size={17} /> Sign out
              </button>
            </div>
          </div>
        </div>
      ) : (
        <DropdownMenu.Root>
          <DropdownMenu.Trigger
            ref={trigger}
            className="profile-trigger"
            aria-label={`Account menu for ${me.name}`}
          >
            <span className="top-avatar" aria-hidden="true">
              {me.name[0].toUpperCase()}
            </span>
            <span className="profile-trigger-name">{me.name}</span>
            <ChevronDown
              className="profile-chevron"
              size={16}
              aria-hidden="true"
            />
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              className="profile-menu"
              align="end"
              sideOffset={8}
              collisionPadding={12}
            >
              <div className="profile-menu-heading">
                <UserRound size={18} />
                <span>
                  <strong>{me.name}</strong>
                  <small>
                    {me.role} · {me.shopName}
                  </small>
                </span>
              </div>
              <DropdownMenu.Separator />
              <DropdownMenu.Item
                className="profile-menu-item"
                onSelect={() => setProfileOpen(true)}
              >
                <UserRound size={17} /> Your profile
              </DropdownMenu.Item>
              <DropdownMenu.Item
                className="profile-menu-item sign-out-action"
                onSelect={onLogout}
              >
                <LogOut size={17} /> Sign out
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      )}
      {profileOpen && (
        <Modal
          title="Your profile"
          onClose={() => {
            setProfileOpen(false);
            requestAnimationFrame(() => trigger.current?.focus());
          }}
        >
          <dl className="profile-details">
            <div>
              <dt>Name</dt>
              <dd>{me.name}</dd>
            </div>
            <div>
              <dt>Shop</dt>
              <dd>{me.shopName}</dd>
            </div>
            <div>
              <dt>Access</dt>
              <dd>{me.role === "owner" ? "Shop owner" : "Staff member"}</dd>
            </div>
            <div>
              <dt>Currency</dt>
              <dd>{me.currency}</dd>
            </div>
          </dl>
        </Modal>
      )}
    </>
  );
}
