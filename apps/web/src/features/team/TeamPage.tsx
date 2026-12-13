import { useState } from "react";
import { Mail, MailCheck, Plus } from "lucide-react";
import type { PendingInvitation, StaffMember } from "../../api/types";
import { Modal } from "../../shared/ui";
import { PermissionFields } from "./PermissionFields";
import type { Permission } from "../../shared/permissions";
export function TeamPage({
  staff,
  invitations,
  onInvite,
  onToggle,
  onPermissions,
}: {
  staff: StaffMember[];
  invitations: PendingInvitation[];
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
          <p>Manage your team and invitations.</p>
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
      <section className="team-pending" aria-labelledby="team-pending-title">
        <div className="team-pending-heading">
          <div>
            <h2 id="team-pending-title">
              Pending invitations
              <span className="team-pending-count">{invitations.length}</span>
            </h2>
            <p>Waiting for teammates to accept their invitation.</p>
          </div>
        </div>
        {invitations.length ? (
          <div className="team-invitation-list">
            {invitations.map((invitation) => (
              <div className="team-invitation" key={invitation.id}>
                <span className="team-invitation-icon" aria-hidden="true">
                  <Mail size={18} strokeWidth={1.8} />
                </span>
                <div className="team-invitation-person">
                  <strong>{invitation.email}</strong>
                  <span>
                    Sent {formatInvitationDate(invitation.created_at)}
                    <span
                      className="team-invitation-separator"
                      aria-hidden="true"
                    >
                      ·
                    </span>
                    Expires {formatInvitationDate(invitation.expires_at)}
                  </span>
                </div>
                <span className="team-pending-status">Pending</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="team-pending-empty">
            <span className="team-pending-empty-icon" aria-hidden="true">
              <MailCheck size={22} strokeWidth={1.7} />
            </span>
            <div>
              <strong>No pending invitations</strong>
              <p>Invitations appear here until your teammate joins.</p>
            </div>
            <button type="button" onClick={onInvite}>
              Invite someone <Plus size={16} />
            </button>
          </div>
        )}
      </section>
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

function formatInvitationDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}
