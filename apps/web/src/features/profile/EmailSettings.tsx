import { useRef, useState, type FormEvent } from "react";
import { Mail } from "lucide-react";
import { send } from "../../api/client";
import { Modal } from "../../shared/ui";
import type { Profile, VerificationResponse } from "./ProfilePage";
import { ProfileSection, useProfileAction } from "./profileActions";

type Step = "details" | "verify-email" | "recover-password";

export function EmailSettings({
  profile,
  onUpdated,
}: {
  profile: Profile;
  onUpdated: (value: Profile) => void;
}) {
  const [open, setOpen] = useState(false);
  const changeButtonRef = useRef<HTMLButtonElement>(null);
  const [step, setStep] = useState<Step>("details");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const { busy, error, setError, run } = useProfileAction();

  function openModal() {
    setStep("details");
    setEmail("");
    setPassword("");
    setEmailCode("");
    setRecoveryCode("");
    setNewPassword("");
    setConfirmPassword("");
    setError("");
    setOpen(true);
  }

  function requestEmailCode(event: FormEvent) {
    event.preventDefault();
    void run(
      () =>
        send<VerificationResponse>("/profile/verification", {
          purpose: "email",
          email: email.trim(),
          currentPassword: password,
        }),
      (result) =>
        result.developmentCode
          ? "Local verification code is ready."
          : "Verification code sent to " + email.trim() + ".",
      (result) => {
        setEmailCode(result.developmentCode ?? "");
        setStep("verify-email");
      },
    );
  }

  function verifyEmail(event: FormEvent) {
    event.preventDefault();
    void run(
      () => send<Profile>("/profile/email", { code: emailCode }),
      "Email address updated.",
      (value) => {
        onUpdated(value);
        setOpen(false);
        setPassword("");
      },
    );
  }

  function requestRecovery() {
    void run(
      () =>
        send<VerificationResponse>("/profile/verification", {
          purpose: "password",
        }),
      (result) =>
        result.developmentCode
          ? "Local verification code is ready."
          : "Verification code sent to " + profile.email + ".",
      (result) => {
        setRecoveryCode(result.developmentCode ?? "");
        setStep("recover-password");
      },
    );
  }

  function recoverPassword(event: FormEvent) {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    void run(
      () =>
        send("/profile/password", {
          code: recoveryCode,
          password: newPassword,
        }),
      "Password changed. Continue with your new email.",
      () => {
        setPassword(newPassword);
        setRecoveryCode("");
        setNewPassword("");
        setConfirmPassword("");
        setStep("details");
      },
    );
  }

  return (
    <ProfileSection
      id="email-heading"
      title="Email address"
      description="Change the address you use to sign in."
      icon={<Mail size={20} />}
    >
      <div className="field profile-email-field">
        <label htmlFor="profile-current-email">Current email</label>
        <div className="profile-email-control">
          <input
            id="profile-current-email"
            type="email"
            value={profile.email}
            readOnly
          />
          <button ref={changeButtonRef} type="button" onClick={openModal}>
            Change
          </button>
        </div>
      </div>

      <Modal
        title={
          step === "recover-password"
            ? "Verify your account"
            : "Change email address"
        }
        onClose={() => {
          if (!busy) setOpen(false);
        }}
        open={open}
        error={error}
        className="profile-email-modal"
        returnFocusTo={changeButtonRef}
      >
        {step === "details" && (
          <form className="profile-form" onSubmit={requestEmailCode}>
            <p>
              Enter your new address and current password. We’ll send a code to
              the new address before making the change.
            </p>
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
            <div className="profile-form-footer profile-email-footer">
              <button
                type="button"
                className="profile-text-button"
                onClick={requestRecovery}
                disabled={busy}
              >
                Forgot your password?
              </button>
              <button
                className="primary"
                disabled={
                  busy ||
                  !email.trim() ||
                  !password ||
                  email.trim().toLowerCase() === profile.email.toLowerCase()
                }
              >
                {busy ? "Sending…" : "Send verification code"}
              </button>
            </div>
          </form>
        )}

        {step === "verify-email" && (
          <form className="profile-form" onSubmit={verifyEmail}>
            <p>
              Enter the six-digit code sent to <strong>{email.trim()}</strong>.
              It expires in 10 minutes.
            </p>
            <label className="field">
              <span>Verification code</span>
              <input
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                value={emailCode}
                onChange={(event) => setEmailCode(event.target.value)}
                required
                autoComplete="one-time-code"
              />
            </label>
            <div className="profile-form-footer">
              <button
                type="button"
                className="profile-text-button"
                onClick={() => {
                  setError("");
                  setStep("details");
                  setEmailCode("");
                }}
              >
                Use another email
              </button>
              <button
                className="primary"
                disabled={busy || emailCode.length !== 6}
              >
                {busy ? "Verifying…" : "Verify and update"}
              </button>
            </div>
          </form>
        )}

        {step === "recover-password" && (
          <form className="profile-form" onSubmit={recoverPassword}>
            <p>
              We sent a code to your current address,{" "}
              <strong>{profile.email}</strong>. Verify it and set a new password
              to continue changing your email.
            </p>
            <label className="field">
              <span>Code from your current email</span>
              <input
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                value={recoveryCode}
                onChange={(event) => setRecoveryCode(event.target.value)}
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
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                required
                autoComplete="new-password"
              />
            </label>
            <label className="field">
              <span>Confirm new password</span>
              <input
                type="password"
                minLength={8}
                maxLength={200}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
                autoComplete="new-password"
              />
            </label>
            <div className="profile-form-footer">
              <button
                type="button"
                className="profile-text-button"
                onClick={() => {
                  setError("");
                  setStep("details");
                }}
              >
                Back
              </button>
              <button
                className="primary"
                disabled={
                  busy || recoveryCode.length !== 6 || newPassword.length < 8
                }
              >
                {busy ? "Updating…" : "Set new password"}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </ProfileSection>
  );
}
