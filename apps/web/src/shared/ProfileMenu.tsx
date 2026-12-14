import { useEffect, useId, useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronDown, LogOut, UserRound, X } from "lucide-react";
import type { Me } from "../api/types";
import { Avatar } from "./Avatar";

export function ProfileMenu({
  me,
  onLogout,
  variant = "account",
  collapsed = false,
  onExpand,
  onProfile,
}: {
  me: Me;
  onLogout: () => void;
  variant?: "account" | "workspace";
  collapsed?: boolean;
  onExpand?: () => void;
  onProfile: () => void;
}) {
  const panelId = useId();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const firstName = me.name.trim().split(/\s+/)[0] || me.name;
  useEffect(() => {
    if (collapsed) setExpanded(false);
  }, [collapsed]);
  return (
    <>
      {variant === "workspace" ? (
        <div className="sidebar-profile">
          <button
            className="shop-switch shop-menu-trigger"
            aria-label={`Shop and profile menu for ${me.shopName}`}
            aria-expanded={expanded}
            aria-controls={panelId}
            onClick={() => {
              if (collapsed) onExpand?.();
              setExpanded(!expanded);
            }}
          >
            <Avatar
              me={me}
              className="shop-avatar"
              fallback={me.shopName[0].toUpperCase()}
            />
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
              <button
                onClick={() => {
                  setExpanded(false);
                  onProfile();
                }}
              >
                <UserRound size={17} /> Your profile
              </button>
              <button className="sign-out-action" onClick={onLogout}>
                <LogOut size={17} /> Sign out
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="desktop-account-menu">
            <DropdownMenu.Root modal={false}>
              <DropdownMenu.Trigger
                className="profile-trigger"
                aria-label={`Account menu for ${me.name}`}
              >
                <Avatar me={me} />
                <span className="profile-trigger-name">Hello, {firstName}</span>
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
                  <DropdownMenu.Item
                    className="profile-menu-item"
                    onSelect={onProfile}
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
          </div>
          <div className="mobile-account-menu">
            <Dialog.Root open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <Dialog.Trigger asChild>
                <button
                  className="profile-trigger"
                  aria-label={`Account menu for ${me.name}`}
                >
                  <Avatar me={me} />
                  <ChevronDown
                    className="profile-chevron"
                    size={16}
                    aria-hidden="true"
                  />
                </button>
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="modal-backdrop" />
                <Dialog.Content
                  className="modal account-sheet"
                  aria-describedby={undefined}
                >
                  <div className="account-sheet-top">
                    <Dialog.Title>Account</Dialog.Title>
                    <Dialog.Close
                      className="icon"
                      aria-label="Close account menu"
                    >
                      <X size={20} />
                    </Dialog.Close>
                  </div>
                  <div className="account-sheet-actions">
                    <button
                      className="profile-menu-item"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onProfile();
                      }}
                    >
                      <UserRound size={18} /> Your profile
                    </button>
                    <button
                      className="profile-menu-item sign-out-action"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onLogout();
                      }}
                    >
                      <LogOut size={18} /> Sign out
                    </button>
                  </div>
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          </div>
        </>
      )}
    </>
  );
}
