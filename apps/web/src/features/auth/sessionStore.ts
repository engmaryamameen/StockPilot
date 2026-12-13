import { api, ApiError } from "../../api/client";
import type { Me } from "../../api/types";

type SessionState =
  | { status: "loading" | "unavailable" | "anonymous"; user: null }
  | { status: "authenticated"; user: Me };

// A request generation prevents an old session check from undoing login/logout.
export function createSessionStore(
  readSession = (signal: AbortSignal) => api<Me>("/me", { signal }),
) {
  let state: SessionState = { status: "loading", user: null };
  let generation = 0;
  let controller: AbortController | undefined;
  const listeners = new Set<() => void>();
  const publish = (next: SessionState) => {
    state = next;
    listeners.forEach((listener) => listener());
  };
  const cancel = () => {
    generation++;
    controller?.abort();
    controller = undefined;
  };
  const setUser = (user: Me | null) => {
    cancel();
    publish(
      user
        ? { status: "authenticated", user }
        : { status: "anonymous", user: null },
    );
  };
  const refresh = async () => {
    cancel();
    const current = generation;
    controller = new AbortController();
    if (!state.user && state.status !== "anonymous")
      publish({ status: "loading", user: null });
    try {
      const user = await readSession(controller.signal);
      if (current !== generation) return;
      // Preserve identity for unchanged sessions so workspace caches stay stable.
      if (state.user && JSON.stringify(state.user) === JSON.stringify(user))
        return;
      publish({ status: "authenticated", user });
    } catch (error) {
      if (current !== generation) return;
      if (error instanceof ApiError && error.status === 401) {
        publish({ status: "anonymous", user: null });
      } else if (!state.user && state.status !== "anonymous") {
        publish({ status: "unavailable", user: null });
      }
      // A network/server error does not invalidate an already verified session.
    }
  };
  return {
    getSnapshot: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setUser,
    refresh,
    cancel,
    expire: (user: Me) => {
      if (state.user !== user) return false;
      setUser(null);
      return true;
    },
  };
}
