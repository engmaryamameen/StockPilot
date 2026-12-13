import { useState } from "react";
import { Field } from "../../shared/ui";

export function InviteForm({ onSave }: { onSave: (v: unknown) => void }) {
  const [email, setEmail] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ email });
      }}
    >
      <p className="form-help">
        Create a link you can share with a staff member. The link expires in 7
        days.
      </p>
      <Field label="Staff email">
        <input
          required
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="staff@example.com"
        />
      </Field>
      <div className="form-actions">
        <button className="primary" type="submit">
          Create and copy invite link
        </button>
      </div>
    </form>
  );
}
