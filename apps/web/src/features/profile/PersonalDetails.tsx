import { useRef, useState, type FormEvent } from "react";
import { Camera, UserRound } from "lucide-react";
import { api, request, send } from "../../api/client";
import type { Profile } from "./ProfilePage";
import {
  ProfileError,
  ProfileSection,
  useProfileAction,
} from "./profileActions";

export function PersonalDetails({
  profile,
  onUpdated,
}: {
  profile: Profile;
  onUpdated: (value: Profile) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(profile.name);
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
  function saveName(event: FormEvent) {
    event.preventDefault();
    void run(
      () => send<Profile>("/profile", { name }, "PATCH"),
      "Your name was updated.",
      onUpdated,
    );
  }
  return (
    <ProfileSection
      id="personal-heading"
      title="Personal details"
      description="How your team sees you in StockPilot."
      icon={<UserRound size={20} />}
    >
      <ProfileError message={error} />
      <div className="profile-photo-row">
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
        <div className="profile-photo-actions">
          <strong>Profile photo</strong>
          <p>JPEG, PNG or WebP, up to 2 MB.</p>
          <div className="profile-inline-actions">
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
              <Camera size={17} /> {busy ? "Please wait…" : "Upload photo"}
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
          </div>
        </div>
      </div>
      <form className="profile-form" onSubmit={saveName}>
        <label className="field">
          <span>Full name</span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            minLength={1}
            maxLength={120}
            required
            autoComplete="name"
          />
        </label>
        <div className="profile-form-footer">
          <button
            className="primary"
            disabled={busy || !name.trim() || name.trim() === profile.name}
          >
            {busy ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </ProfileSection>
  );
}
