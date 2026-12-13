import type { Me } from "../api/types";

export function Avatar({
  me,
  className = "top-avatar",
}: {
  me: Me;
  className?: string;
}) {
  return (
    <span className={className} aria-hidden="true">
      {me.avatarVersion ? (
        <img src={`/api/profile/avatar?v=${me.avatarVersion}`} alt="" />
      ) : (
        me.name[0].toUpperCase()
      )}
    </span>
  );
}
