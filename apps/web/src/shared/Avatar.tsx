import type { Me } from "../api/types";

export function Avatar({
  me,
  className = "top-avatar",
  fallback = me.name[0].toUpperCase(),
}: {
  me: Me;
  className?: string;
  fallback?: string;
}) {
  return (
    <span className={className} aria-hidden="true">
      {me.avatarVersion ? (
        <img src={`/api/profile/avatar?v=${me.avatarVersion}`} alt="" />
      ) : (
        fallback
      )}
    </span>
  );
}
