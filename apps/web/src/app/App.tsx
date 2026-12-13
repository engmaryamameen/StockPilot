import { useState } from "react";
import { api } from "../api/client";
import { Auth } from "../features/auth/Auth";
import { useSession } from "../features/auth/useSession";
import { useToast } from "../shared/ToastProvider";
import { Workspace } from "./Workspace";

export function App() {
  const { status, user, session } = useSession();
  const [error, setError] = useState("");
  const notify = useToast();
  if (status === "loading")
    return (
      <div className="loading" role="status">
        Loading StockPilot…
      </div>
    );
  if (status === "unavailable")
    return (
      <div className="session-recovery" role="alert">
        <h1>We couldn’t check your session.</h1>
        <p>
          Your connection or the server may be temporarily unavailable. Try
          again to return to your shop.
        </p>
        <button className="primary" onClick={() => void session.refresh()}>
          Try again
        </button>
      </div>
    );
  if (!user)
    return (
      <Auth
        error={error}
        setError={setError}
        onSuccess={(me, message) => {
          setError("");
          session.setUser(me);
          notify(message);
        }}
      />
    );
  return (
    <Workspace
      key={`${user.id}:${user.shopId}:${user.role}`}
      me={user}
      onProfileUpdated={() => session.refresh()}
      onAccountDeactivated={() => {
        session.setUser(null);
      }}
      onSessionExpired={() => {
        if (session.expire(user))
          notify("Your session has ended. Please sign in again.", "error");
      }}
      onLogout={async () => {
        await api("/auth/logout", { method: "POST" });
        session.setUser(null);
        setError("");
        notify("You’re signed out. See you next time.");
      }}
    />
  );
}
