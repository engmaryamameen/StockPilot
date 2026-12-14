import { useMemo, useState } from "react";
import { Mail, MailCheck, Plus } from "lucide-react";
import type { PendingInvitation, StaffMember } from "../../api/types";
import { Modal } from "../../shared/ui";
import { PermissionFields } from "./PermissionFields";
import type { Permission } from "../../shared/permissions";
import {
  SortableHeader,
  nextSort,
  type SortState,
} from "../../shared/SortableHeader";

type TeamSortField = "created" | "name" | "email" | "role" | "access";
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
  const [sort, setSort] = useState<SortState<TeamSortField>>({
    field: "created",
    direction: "asc",
  });
  const sortedStaff = useMemo(() => {
    const order = new Map(staff.map((member, index) => [member.id, index]));
    return [...staff].sort((a, b) => {
      const comparison =
        sort.field === "created"
          ? (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0)
          : sort.field === "access"
            ? Number(b.active) - Number(a.active)
            : a[sort.field].localeCompare(b[sort.field], undefined, {
                sensitivity: "base",
              });
      return (
        (comparison || a.id.localeCompare(b.id)) *
        (sort.direction === "asc" ? 1 : -1)
      );
    });
  }, [staff, sort]);
  const onSort = (field: TeamSortField) =>
    setSort((current) => nextSort(current, field));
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
                <SortableHeader
                  label="No."
                  field="created"
                  sort={sort}
                  onSort={onSort}
                  className="row-number"
                />
                <SortableHeader
                  label="NAME"
                  field="name"
                  sort={sort}
                  onSort={onSort}
                />
                <SortableHeader
                  label="EMAIL"
                  field="email"
                  sort={sort}
                  onSort={onSort}
                />
                <SortableHeader
                  label="ROLE"
                  field="role"
                  sort={sort}
                  onSort={onSort}
                />
                <SortableHeader
                  label="ACCESS"
                  field="access"
                  sort={sort}
                  onSort={onSort}
                />
                <th></th>
              </tr>
            </thead>
            <tbody>
              {sortedStaff.map((s, index) => (
                <tr key={s.id}>
                  <td className="row-number">{index + 1}</td>
                  <td>
                    <div className="team-person">
                      <TeamAvatar member={s} />
                      <strong>{s.name}</strong>
                    </div>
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
          {sortedStaff.map((member) => (
            <article className="mobile-record" key={member.id}>
              <div className="record-head">
                <div className="team-person">
                  <TeamAvatar member={member} />
                  <strong>{member.name}</strong>
                </div>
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

function TeamAvatar({ member }: { member: StaffMember }) {
  return (
    <span className="team-avatar" aria-hidden="true">
      {member.avatarVersion ? (
        <img
          src={`/api/staff/${member.id}/avatar?v=${member.avatarVersion}`}
          alt=""
        />
      ) : (
        member.name[0].toUpperCase()
      )}
    </span>
  );
}

function formatInvitationDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}
