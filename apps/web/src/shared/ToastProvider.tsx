import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Check, CircleAlert, X } from "lucide-react";
import "../styles/toasts.css";

type Toast = { id: number; message: string; tone: "success" | "error" };
type Notify = (message: string, tone?: Toast["tone"]) => void;
const ToastContext = createContext<Notify | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const sequence = useRef(0);
  const notify = useCallback<Notify>((message, tone = "success") => {
    const id = ++sequence.current;
    setToasts((current) => [...current.slice(-2), { id, message, tone }]);
  }, []);
  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);
  return (
    <ToastContext.Provider value={notify}>
      {children}
      <section className="toast-stack" aria-label="Notifications">
        {toasts.map((toast) => (
          <ToastMessage key={toast.id} toast={toast} dismiss={dismiss} />
        ))}
      </section>
    </ToastContext.Provider>
  );
}

function ToastMessage({
  toast,
  dismiss,
}: {
  toast: Toast;
  dismiss: (id: number) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(document.hidden);
  useEffect(() => {
    const update = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  useEffect(() => {
    if (hovered || focused || hidden || toast.tone === "error") return;
    const timer = window.setTimeout(() => dismiss(toast.id), 6000);
    return () => window.clearTimeout(timer);
  }, [hovered, focused, hidden, toast.id, toast.tone, dismiss]);
  return (
    <div
      className={`toast toast-${toast.tone}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setFocused(false);
      }}
    >
      <span className="toast-symbol" aria-hidden="true">
        {toast.tone === "success" ? (
          <Check size={19} />
        ) : (
          <CircleAlert size={19} />
        )}
      </span>
      <div
        className="toast-copy"
        role={toast.tone === "error" ? "alert" : "status"}
        aria-atomic="true"
      >
        <strong>
          {toast.tone === "success" ? "All set" : "Something needs attention"}
        </strong>
        <p>{toast.message}</p>
      </div>
      <button
        type="button"
        className="toast-close"
        aria-label={`Dismiss notification: ${toast.message}`}
        onClick={() => dismiss(toast.id)}
      >
        <X size={18} />
      </button>
    </div>
  );
}

export function useToast() {
  const notify = useContext(ToastContext);
  if (!notify) throw new Error("useToast must be used within ToastProvider");
  return notify;
}
