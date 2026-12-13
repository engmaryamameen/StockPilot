import { useState, type FormEvent } from "react";
import { KeyRound, ShieldCheck } from "lucide-react";
import { send } from "../../api/client";
import type { VerificationResponse } from "./ProfilePage";
import {
  ProfileError,
  ProfileSection,
  useProfileAction,
} from "./profileActions";

export function SecuritySettings({ email }: { email: string }) {
  const [pending, setPending] = useState(false);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const { busy, error, setError, run } = useProfileAction();
  function requestCode() {
    void run(
      () =>
        send<VerificationResponse>("/profile/verification", {
          purpose: "password",
        }),
      (result) =>
        result.developmentCode
          ? "Local verification code is ready."
          : "Verification code sent. Check your email.",
      (result) => {
        setPending(true);
        if (result.developmentCode) setCode(result.developmentCode);
      },
    );
  }
  function changePassword(event: FormEvent) {
    event.preventDefault();
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    void run(
      () => send("/profile/password", { code, password }),
      "Password changed. Other sessions have been signed out.",
      () => {
        setPending(false);
        setCode("");
        setPassword("");
        setConfirm("");
      },
    );
  }
  return (
    <ProfileSection
      id="security-heading"
      title="Security"
      description="Protect access to your account."
      icon={<ShieldCheck size={20} />}
    >
      <ProfileError message={error} />
      <div className="profile-security-note">
        <KeyRound size={18} />
        <span>
          To change your password, first verify the email address on your
          account.
        </span>
      </div>
      {!pending ? (
        <button
          type="button"
          className="secondary"
          disabled={busy}
          onClick={requestCode}
        >
          {busy ? "Sending…" : "Email me a verification code"}
        </button>
      ) : (
        <form className="profile-form" onSubmit={changePassword}>
          <p>
            Enter the code sent to <strong>{email}</strong>.
          </p>
          <label className="field">
            <span>Verification code</span>
            <input
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              required
              autoComplete="one-time-code"
            />
          </label>
          <label className="field">
            <span>New password</span>
            <input
              type="password"
              minLength={8}
              maxLength={200}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              autoComplete="new-password"
            />
          </label>
          <label className="field">
            <span>Confirm new password</span>
            <input
              type="password"
              minLength={8}
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              required
              autoComplete="new-password"
            />
          </label>
          <div className="profile-form-footer">
            <button
              type="button"
              className="profile-text-button"
              onClick={() => setPending(false)}
            >
              Cancel
            </button>
            <button
              className="primary"
              disabled={busy || code.length !== 6 || password.length < 8}
            >
              {busy ? "Updating…" : "Change password"}
            </button>
          </div>
        </form>
      )}
    </ProfileSection>
  );
}
