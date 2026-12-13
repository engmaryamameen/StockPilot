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
      <div className="page-heading">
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
                <th>NAME</th>
                <th>EMAIL</th>
                <th>ROLE</th>
                <th>ACCESS</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {staff.map((s) => (
                <tr key={s.id}>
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
      </div>
    </>
  );
}
