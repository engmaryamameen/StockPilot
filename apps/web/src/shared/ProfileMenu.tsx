import { useEffect, useId, useRef, useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronDown, LogOut, UserRound, X } from "lucide-react";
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
  const mobileTrigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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
        <>
          <div className="desktop-account-menu">
            <DropdownMenu.Root modal={false}>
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
                  <AccountHeading me={me} />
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
          </div>
          <div className="mobile-account-menu">
            <Dialog.Root open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <Dialog.Trigger asChild>
                <button
                  ref={mobileTrigger}
                  className="profile-trigger"
                  aria-label={`Account menu for ${me.name}`}
                >
                  <span className="top-avatar" aria-hidden="true">
                    {me.name[0].toUpperCase()}
                  </span>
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
                  <AccountHeading me={me} />
                  <div className="account-sheet-actions">
                    <button
                      className="profile-menu-item"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setProfileOpen(true);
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
      {profileOpen && (
        <Modal
          title="Your profile"
          onClose={() => {
            setProfileOpen(false);
            requestAnimationFrame(() =>
              (window.matchMedia("(max-width: 800px)").matches
                ? mobileTrigger
                : trigger
              ).current?.focus(),
            );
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

function AccountHeading({ me }: { me: Me }) {
  return (
    <div className="profile-menu-heading">
      <span className="profile-menu-avatar" aria-hidden="true">
        {me.name[0].toUpperCase()}
      </span>
      <span>
        <strong>{me.name}</strong>
        <small>
          {me.role} · {me.shopName}
        </small>
      </span>
    </div>
  );
}
