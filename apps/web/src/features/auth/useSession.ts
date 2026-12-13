import { useEffect, useState, useSyncExternalStore } from "react";
import { createSessionStore } from "./sessionStore";

export function useSession() {
  const [session] = useState(createSessionStore);
  const state = useSyncExternalStore(session.subscribe, session.getSnapshot);
  useEffect(() => {
    void session.refresh();
    const recheck = () => {
      if (document.visibilityState === "visible") void session.refresh();
    };
    window.addEventListener("focus", recheck);
    window.addEventListener("online", recheck);
    return () => {
      session.cancel();
      window.removeEventListener("focus", recheck);
      window.removeEventListener("online", recheck);
    };
  }, [session]);
  return { ...state, session };
}
