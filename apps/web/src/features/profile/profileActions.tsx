import { useState, type ReactNode } from "react";
import { useToast } from "../../shared/ToastProvider";
import { errorMessage } from "../../shared/error";

export function useProfileAction() {
  const notify = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run<T>(
    action: () => Promise<T>,
    message: string | ((result: T) => string),
    onSuccess?: (result: T) => void,
  ) {
    setBusy(true);
    setError("");
    try {
      const result = await action();
      onSuccess?.(result);
      notify(typeof message === "string" ? message : message(result));
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, setError, run };
}

export function ProfileError({ message }: { message: string }) {
  return message ? (
    <div className="profile-error" role="alert">
      {message}
    </div>
  ) : null;
}

export function ProfileSection({
  id,
  title,
  description,
  icon,
  danger = false,
  children,
}: {
  id: string;
  title: string;
  description: string;
  icon: ReactNode;
  danger?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className={`profile-section ${danger ? "profile-danger" : ""}`}
      aria-labelledby={id}
    >
      <div className="profile-section-heading">
        <span className="profile-section-icon">{icon}</span>
        <div>
          <h2 id={id}>{title}</h2>
          <p>{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}
