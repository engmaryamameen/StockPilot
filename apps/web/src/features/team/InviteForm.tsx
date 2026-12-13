import { useId, useState } from "react";
import { ArrowRight, Mail } from "lucide-react";
import { Field } from "../../shared/ui";
import { PermissionFields } from "./PermissionFields";
import {
  defaultStaffPermissions,
  type Permission,
} from "../../shared/permissions";

export function InviteForm({
  onSave,
}: {
  onSave: (v: { email: string; permissions: Permission[] }) => Promise<void>;
}) {
  const [email, setEmail] = useState("");
  const [permissions, setPermissions] = useState<Permission[]>(
    defaultStaffPermissions,
  );
  const [submitting, setSubmitting] = useState(false);
  const helpId = useId();
  return (
    <form
      className="invite-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (submitting) return;
        setSubmitting(true);
        try {
          await onSave({ email: email.trim(), permissions });
        } finally {
          setSubmitting(false);
        }
      }}
    >
      <div className="invite-intro">
        <span className="invite-intro-icon" aria-hidden="true">
          <Mail size={22} strokeWidth={1.8} />
        </span>
        <div>
          <strong>Bring someone onto your team</strong>
          <p id={helpId}>
            Send a private invitation to a staff member. Their link is valid for
            7 days.
          </p>
        </div>
      </div>
      <Field label="Staff email address">
        <input
          required
          type="email"
          autoComplete="email"
          aria-describedby={helpId}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="staff@example.com"
        />
      </Field>
      <PermissionFields value={permissions} onChange={setPermissions} />
      <div className="form-actions invite-actions">
        <span>Only the shop owner can send invitations.</span>
        <button className="primary" type="submit" disabled={submitting}>
          {submitting ? "Sending…" : "Send invitation"}
          {!submitting && <ArrowRight size={17} aria-hidden="true" />}
        </button>
      </div>
    </form>
  );
}
