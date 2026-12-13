import { useRef } from "react";
import { Camera } from "lucide-react";
import type { Me } from "../../api/types";
import { api, request } from "../../api/client";
import type { Profile } from "./ProfilePage";
import { ProfileError, useProfileAction } from "./profileActions";

export function ProfileIdentity({
  profile,
  me,
  onUpdated,
}: {
  profile: Profile;
  me: Me;
  onUpdated: (value: Profile) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const { busy, error, setError, run } = useProfileAction();

  function upload(file?: File) {
    if (!file) return;
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 2 * 1024 * 1024
    ) {
      setError("Choose a JPEG, PNG, or WebP image under 2 MB.");
      return;
    }
    void run(
      async () => {
        const response = await request("/profile/avatar", {
          method: "PUT",
          headers: { "Content-Type": file.type },
          body: file,
        });
        return response.json() as Promise<Profile>;
      },
      "Your photo was updated.",
      onUpdated,
    );
  }

  return (
    <section className="profile-identity" aria-label="Your account">
      <div className="profile-identity-main">
        <span className="profile-photo" aria-label="Profile photo">
          {profile.avatarVersion ? (
            <img
              src={`/api/profile/avatar?v=${profile.avatarVersion}`}
              alt=""
            />
          ) : (
            profile.name[0].toUpperCase()
          )}
        </span>
        <div className="profile-identity-copy">
          <span className="profile-identity-label">YOUR ACCOUNT</span>
          <h2>{profile.name}</h2>
          <p>{profile.email}</p>
          <span className="profile-role">
            {me.role === "owner" ? "Owner" : "Staff member"} at {me.shopName}
          </span>
        </div>
      </div>
      <div className="profile-identity-actions">
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          aria-label="Choose profile photo"
          onChange={(event) => {
            upload(event.target.files?.[0]);
            event.currentTarget.value = "";
          }}
        />
        <button
          className="secondary"
          type="button"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
        >
          <Camera size={17} /> {busy ? "Please wait…" : "Change photo"}
        </button>
        {profile.avatarVersion && (
          <button
            className="profile-text-button"
            type="button"
            disabled={busy}
            onClick={() =>
              void run(
                () => api<Profile>("/profile/avatar", { method: "DELETE" }),
                "Your photo was removed.",
                onUpdated,
              )
            }
          >
            Remove
          </button>
        )}
        <small>JPEG, PNG or WebP · Up to 2 MB</small>
      </div>
      <ProfileError message={error} />
    </section>
  );
}
