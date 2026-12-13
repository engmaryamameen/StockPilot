import { useState, type FormEvent } from "react";
import { Mail } from "lucide-react";
import { send } from "../../api/client";
import type { Profile, VerificationResponse } from "./ProfilePage";
import {
  ProfileError,
  ProfileSection,
  useProfileAction,
} from "./profileActions";

export function EmailSettings({
  profile,
  onUpdated,
}: {
  profile: Profile;
  onUpdated: (value: Profile) => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const { busy, error, run } = useProfileAction();
  function requestCode(event: FormEvent) {
    event.preventDefault();
    void run(
      () =>
        send<VerificationResponse>("/profile/verification", {
          purpose: "email",
          email,
          currentPassword: password,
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
  function verify(event: FormEvent) {
    event.preventDefault();
    void run(
      () => send<Profile>("/profile/email", { code }),
      "Your email address was updated.",
      (value) => {
        onUpdated(value);
        setPending(false);
        setCode("");
        setPassword("");
        setEmail("");
      },
    );
  }
  return (
    <ProfileSection
      id="email-heading"
      title="Email address"
      description="We’ll verify a new address before using it."
      icon={<Mail size={20} />}
    >
      <ProfileError message={error} />
      <div className="profile-current-email">
        <span>Current email</span>
        <strong>{profile.email}</strong>
      </div>
      {!pending ? (
        <form className="profile-form" onSubmit={requestCode}>
          <label className="field">
            <span>New email address</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              required
              autoComplete="email"
            />
          </label>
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
              className="secondary"
              disabled={
                busy ||
                !email ||
                !password ||
                email.toLowerCase() === profile.email.toLowerCase()
              }
            >
              {busy ? "Sending…" : "Send verification code"}
            </button>
          </div>
        </form>
      ) : (
        <form className="profile-form" onSubmit={verify}>
          <p>
            Enter the six-digit code sent to <strong>{email}</strong>.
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
          <div className="profile-form-footer">
            <button
              type="button"
              className="profile-text-button"
              onClick={() => {
                setPending(false);
                setCode("");
              }}
            >
              Use another email
            </button>
            <button className="primary" disabled={busy || code.length !== 6}>
              {busy ? "Verifying…" : "Verify and update"}
            </button>
          </div>
        </form>
      )}
    </ProfileSection>
  );
}
