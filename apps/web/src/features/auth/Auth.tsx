import React, { useState } from "react";
import { ArrowRight, Boxes, TrendingUp } from "lucide-react";
import type { Me } from "../../api/types";
import { api, send } from "../../api/client";
import { Field } from "../../shared/ui";
import { errorMessage } from "../../shared/error";

export function Auth({
  onSuccess,
  error,
  setError,
}: {
  onSuccess: (m: Me) => void;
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
  const [currency, setCurrency] = useState<"PKR" | "USD">("PKR");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "login") await send("/auth/login", { email, password });
      else if (mode === "register")
        await send("/auth/register", {
          shopName,
          name,
          email,
          password,
          currency,
        });
      else await send("/invitations/accept", { token: invite, name, password });
      onSuccess(await api<Me>("/me"));
      history.replaceState({}, "", location.pathname);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="auth-page">
      <div className="auth-art">
        <div className="auth-brand">
          <div className="brand-icon">
            <Boxes size={23} />
          </div>{" "}
          StockPilot
        </div>
        <div className="art-content">
          <div className="art-badge">✳ BUILT FOR THE WAY SHOPS WORK</div>
          <h1>
            Know what’s on your shelves. <em>Always.</em>
          </h1>
          <p>Products, orders, and every stock change in one simple place.</p>
          <div className="art-card">
            <span className="art-card-icon">
              <TrendingUp size={25} />
            </span>
            <div>
              <strong>Clarity for every shift</strong>
              <small>
                See what sold, what changed, and what needs restocking.
              </small>
            </div>
          </div>
        </div>
        <div className="art-footer">A calmer way to run your shop.</div>
      </div>
      <div className="auth-panel">
        <form className="auth-form" onSubmit={submit}>
          <div className="mobile-auth-brand mobile-only">
            <Boxes size={24} /> StockPilot
          </div>
          <div className="eyebrow">WELCOME TO STOCKPILOT</div>
          <h2>
            {mode === "login"
              ? "Welcome back"
              : mode === "register"
                ? "Create your shop"
                : "Join your team"}
          </h2>
          <p>
            {mode === "login"
              ? "Sign in to see what needs your attention."
              : mode === "register"
                ? "Start with a clear view of your inventory."
                : "Set up your staff account to get started."}
          </p>
          {error && <div className="alert error">{error}</div>}
          {mode !== "login" && (
            <Field label="Your name">
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
              />
            </Field>
          )}
          {mode === "register" && (
            <Field label="Shop name">
              <input
                required
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="e.g. My Corner Shop"
              />
            </Field>
          )}
          {mode !== "invite" && (
            <Field label="Email address">
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </Field>
          )}
          <Field label="Password">
            <input
              required
              type="password"
              minLength={mode === "login" ? undefined : 8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
            />
          </Field>
          {mode === "register" && (
            <Field label="Currency">
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as "PKR" | "USD")}
              >
                <option value="PKR">PKR — Pakistani rupee</option>
                <option value="USD">USD — US dollar</option>
              </select>
            </Field>
          )}
          <button className="primary auth-submit" disabled={busy}>
            {busy
              ? "Please wait…"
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
                <button type="button" onClick={() => setMode("register")}>
                  Create a shop
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button type="button" onClick={() => setMode("login")}>
                  Sign in
                </button>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
