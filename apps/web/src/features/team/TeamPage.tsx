import { useState } from "react";
import { Plus } from "lucide-react";
import type { StaffMember } from "../../api/types";
import { Modal } from "../../shared/ui";
import { PermissionFields } from "./PermissionFields";
import type { Permission } from "../../shared/permissions";
export function TeamPage({
  staff,
  onInvite,
  onToggle,
  onPermissions,
}: {
  staff: StaffMember[];
  onInvite: () => void;
  onToggle: (member: StaffMember) => void;
  onPermissions: (
    member: StaffMember,
    permissions: Permission[],
  ) => Promise<boolean>;
}) {
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [saving, setSaving] = useState(false);
  function edit(member: StaffMember) {
    setEditing(member);
    setPermissions(member.permissions);
  }
  return (
    <>
      <div className="page-heading page-heading--compact">
        <div>
          <div className="eyebrow">PEOPLE & ACCESS</div>
          <h1>Team</h1>
          <p>Invite staff and manage their shop access.</p>
        </div>
        <button className="primary" onClick={onInvite}>
          <Plus size={18} /> Invite staff
        </button>
      </div>
      <div className="card table-card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th className="row-number" scope="col">
                  No.
                </th>
                <th>NAME</th>
                <th>EMAIL</th>
                <th>ROLE</th>
                <th>ACCESS</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {staff.map((s, index) => (
                <tr key={s.id}>
                  <td className="row-number">{index + 1}</td>
                  <td>
                    <strong>{s.name}</strong>
                  </td>
                  <td>{s.email}</td>
                  <td className="capitalize">{s.role}</td>
                  <td>
                    <span className={s.active ? "good-pill" : "neutral-pill"}>
                      {s.active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    {s.role === "staff" && (
                      <div className="row-actions">
                        <button onClick={() => edit(s)}>Permissions</button>
                        <button onClick={() => onToggle(s)}>
                          {s.active ? "Deactivate" : "Reactivate"}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mobile-cards">
          {staff.map((member) => (
            <article className="mobile-record" key={member.id}>
              <div className="record-head">
                <strong>{member.name}</strong>
                <span className={member.active ? "good-pill" : "neutral-pill"}>
                  {member.active ? "Active" : "Inactive"}
                </span>
              </div>
              <div className="record-details">
                <div>
                  <small>Email</small>
                  <strong>{member.email}</strong>
                </div>
                <div>
                  <small>Role</small>
                  <strong className="capitalize">{member.role}</strong>
                </div>
              </div>
              {member.role === "staff" && (
                <div className="record-actions">
                  <button className="secondary" onClick={() => edit(member)}>
                    Permissions
                  </button>
                  <button
                    className="secondary"
                    onClick={() => onToggle(member)}
                  >
                    {member.active ? "Deactivate" : "Reactivate"}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      </div>
      {editing && (
        <Modal
          title={`Permissions · ${editing.name}`}
          onClose={() => setEditing(null)}
        >
          <form
            onSubmit={async (event) => {
              event.preventDefault();
              if (saving) return;
              setSaving(true);
              try {
                if (await onPermissions(editing, permissions)) setEditing(null);
              } finally {
                setSaving(false);
              }
            }}
          >
            <PermissionFields value={permissions} onChange={setPermissions} />
            <div className="form-actions">
              <button
                className="primary"
                disabled={
                  saving || permissions.join() === editing.permissions.join()
                }
                type="submit"
              >
                {saving ? "Saving…" : "Save permissions"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
