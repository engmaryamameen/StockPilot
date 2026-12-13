import { useState, type FormEvent } from "react";
import { Check, Trash2 } from "lucide-react";
import type { Me } from "../../api/types";
import { send } from "../../api/client";
import {
  ProfileError,
  ProfileSection,
  useProfileAction,
} from "./profileActions";

export function AccountOverview({
  me,
  onDeactivated,
}: {
  me: Me;
  onDeactivated: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [password, setPassword] = useState("");
  const { busy, error, run } = useProfileAction();
  function deactivate(event: FormEvent) {
    event.preventDefault();
    void run(
      () => send("/profile/deactivate", { password }),
      "Your account was deactivated.",
      onDeactivated,
    );
  }
  return (
    <>
      <ProfileSection
        id="workspace-heading"
        title="Your workspace"
        description="Your current access in StockPilot."
        icon={<Check size={20} />}
      >
        <dl className="profile-facts">
          <div>
            <dt>Shop</dt>
            <dd>{me.shopName}</dd>
          </div>
          <div>
            <dt>Role</dt>
            <dd>{me.role === "owner" ? "Owner" : "Staff member"}</dd>
          </div>
          <div>
            <dt>Currency</dt>
            <dd>{me.currency}</dd>
          </div>
        </dl>
      </ProfileSection>
      <ProfileSection
        id="deactivate-heading"
        title="Deactivate account"
        description="You’ll lose access to every workspace. Your shop records remain stored."
        icon={<Trash2 size={20} />}
        danger
      >
        <ProfileError message={error} />
        {!confirming ? (
          <button
            className="profile-danger-button"
            type="button"
            onClick={() => setConfirming(true)}
          >
            Deactivate my account
          </button>
        ) : (
          <form className="profile-form" onSubmit={deactivate}>
            <p>
              Confirm with your password. You will be signed out immediately.
            </p>
            <label className="field">
              <span>Current password</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                autoComplete="current-password"
              />
            </label>
            <div className="profile-form-footer">
              <button
                type="button"
                className="profile-text-button"
                onClick={() => {
                  setConfirming(false);
                  setPassword("");
                }}
              >
                Cancel
              </button>
              <button
                className="profile-danger-button"
                disabled={busy || !password}
              >
                {busy ? "Deactivating…" : "Confirm deactivation"}
              </button>
            </div>
          </form>
        )}
      </ProfileSection>
    </>
  );
}
