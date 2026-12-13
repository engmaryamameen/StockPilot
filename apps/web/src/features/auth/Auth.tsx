import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import type { Me } from "../../api/types";
import { api, send } from "../../api/client";
import { SelectControl } from "../../shared/SelectControl";
import { currencyOptions } from "../../shared/currency";
import { errorMessage } from "../../shared/error";
import { AuthField } from "./AuthField";

export function Auth({
  onSuccess,
  error,
  setError,
}: {
  onSuccess: (m: Me, message: string) => void;
  error: string;
  setError: (v: string) => void;
}) {
  const invite = new URLSearchParams(location.search).get("invite");
  const [mode, setMode] = useState<"login" | "register" | "invite">(
    invite ? "invite" : "login",
  );
  const [name, setName] = useState("");
  const [shopName, setShopName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currency, setCurrency] = useState("");
  const [accountReady, setAccountReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (mode === "register" && !currency) {
      setError("Choose a currency for your shop.");
      return;
    }
    setBusy(true);
    let authenticated = accountReady;
    try {
      if (!authenticated) {
        if (mode === "login") await send("/auth/login", { email, password });
        else if (mode === "register")
          await send("/auth/register", {
            shopName,
            name,
            email,
            password,
            currency,
          });
        else
          await send("/invitations/accept", { token: invite, name, password });
        authenticated = true;
      }
      const user = await api<Me>("/me");
      onSuccess(
        user,
        mode === "login"
          ? `Welcome back, ${user.name.split(" ")[0]}! Your shop is ready.`
          : mode === "register"
            ? `Welcome to StockPilot! ${user.shopName} is ready for your first product.`
            : `You’re in! Welcome to ${user.shopName}.`,
      );
      history.replaceState({}, "", location.pathname);
    } catch (e) {
      // Only show the recovery state if authentication succeeded but /me failed.
      // Changing the form while /me is loading causes a visible flash on login.
      if (authenticated) setAccountReady(true);
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className={`auth-page auth-page-${mode}`}>
      <div className="auth-card">
        <div className="auth-art">
          <div className="auth-orbit" aria-hidden="true">
            <svg
              className="auth-symbol"
              viewBox="0 0 400 400"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M285 92C251 54 173 57 145 108C118 157 151 183 204 173C256 163 280 194 257 241C233 289 164 304 120 274"
                stroke="currentColor"
                strokeWidth="54"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="auth-streaks auth-streaks-left" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <div className="auth-streaks auth-streaks-right" aria-hidden="true">
            <i />
            <i />
          </div>
          <div className="art-content">
            <div className="art-badge">A CLEARER WAY TO RUN YOUR SHOP</div>
            <h1>
              Keep every shelf <em>in sight.</em>
            </h1>
            <p>
              Products, orders, and stock changes together in one calm
              workspace.
            </p>
          </div>
          <div className="art-footer">
            StockPilot · Built for everyday shop work
          </div>
        </div>
        <div className="auth-panel">
          <form className="auth-form" onSubmit={submit}>
            <h2>
              {mode === "login"
                ? "Welcome back."
                : mode === "register"
                  ? "Start your shop."
                  : "Join your team."}
            </h2>
            <p>
              {mode === "login"
                ? "Sign in to see what needs your attention today."
                : mode === "register"
                  ? "Create an owner account and set up your workspace."
                  : "Finish your staff account to access your shop."}
            </p>
            {error && (
              <div className="alert error" role="alert">
                {error}
              </div>
            )}
            <fieldset className="auth-fields" disabled={busy || accountReady}>
              {mode !== "login" && (
                <AuthField
                  label="Your name"
                  value={name}
                  onChange={setName}
                  placeholder="Your full name"
                  autoComplete="name"
                />
              )}
              {mode === "register" && (
                <AuthField
                  label="Shop name"
                  value={shopName}
                  onChange={setShopName}
                  placeholder="Your shop name"
                  autoComplete="organization"
                />
              )}
              {mode !== "invite" && (
                <AuthField
                  label="Email address"
                  value={email}
                  onChange={setEmail}
                  placeholder="you@example.com"
                  type="email"
                  autoComplete="email"
                />
              )}
              <AuthField
                label="Password"
                value={password}
                onChange={setPassword}
                placeholder={
                  mode === "login"
                    ? "Enter your password"
                    : "At least 8 characters"
                }
                type="password"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                minLength={mode === "login" ? undefined : 8}
              />
              {mode === "register" && (
                <SelectControl
                  label="Currency"
                  value={currency}
                  onChange={setCurrency}
                  options={currencyOptions}
                  searchable
                  required
                />
              )}
            </fieldset>
            {accountReady && (
              <p className="form-hint">
                Your account is verified. If the connection was interrupted,
                continue to load your shop.
              </p>
            )}
            <button className="primary auth-submit" disabled={busy}>
              {busy
                ? "Please wait…"
                : accountReady
                  ? "Continue to your shop"
                  : mode === "login"
                    ? "Sign in"
                    : mode === "register"
                      ? "Create shop"
                      : "Accept invite"}{" "}
              <ArrowRight size={18} />
            </button>
            <div className="auth-toggle">
              {mode === "login" ? (
                <>
                  New to StockPilot?{" "}
                  <button
                    type="button"
                    disabled={busy || accountReady}
                    onClick={() => {
                      setError("");
                      setMode("register");
                    }}
                  >
                    Create a shop
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    type="button"
                    disabled={busy || accountReady}
                    onClick={() => {
                      setError("");
                      setMode("login");
                    }}
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
