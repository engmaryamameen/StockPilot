import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { ChevronDown, LogOut, UserRound } from "lucide-react";
import type { Me } from "../api/types";

export function ProfileMenu({
  me,
  onLogout,
}: {
  me: Me;
  onLogout: () => void;
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        className="profile-trigger"
        aria-label={`Account menu for ${me.name}`}
      >
        <span className="top-avatar">{me.name[0].toUpperCase()}</span>
        <span className="profile-trigger-name">{me.name}</span>
        <ChevronDown size={16} />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className="profile-menu"
          align="end"
          sideOffset={8}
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
          <DropdownMenu.Item className="profile-menu-item" onSelect={onLogout}>
            <LogOut size={17} /> Sign out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
