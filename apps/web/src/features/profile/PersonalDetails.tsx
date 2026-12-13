import { useEffect, useState, type FormEvent } from "react";
import { UserRound } from "lucide-react";
import { send } from "../../api/client";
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
  const [name, setName] = useState(profile.name);
  const { busy, error, run } = useProfileAction();
  useEffect(() => setName(profile.name), [profile.name]);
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
      description="The name your team sees in StockPilot."
      icon={<UserRound size={20} />}
    >
      <ProfileError message={error} />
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
