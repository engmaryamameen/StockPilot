import { Plus } from "lucide-react";
import type { StaffMember } from "../../api/types";
export function TeamPage({
  staff,
  onInvite,
  onToggle,
}: {
  staff: StaffMember[];
  onInvite: () => void;
  onToggle: (member: StaffMember) => void;
}) {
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
                      <button
                        className="link-button"
                        onClick={() => onToggle(s)}
                      >
                        {s.active ? "Deactivate" : "Reactivate"}
                      </button>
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
    </>
  );
}
