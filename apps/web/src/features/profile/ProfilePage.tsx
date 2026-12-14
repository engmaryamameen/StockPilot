import { useEffect, useState } from "react";
import type { Me } from "../../api/types";
import { api } from "../../api/client";
import { errorMessage } from "../../shared/error";
import { PersonalDetails } from "./PersonalDetails";
import { EmailSettings } from "./EmailSettings";
import { SecuritySettings } from "./SecuritySettings";
import { AccountOverview } from "./AccountOverview";
import { ProfileIdentity } from "./ProfileIdentity";
import { ShopSettings } from "./ShopSettings";

export type Profile = {
  name: string;
  email: string;
  avatarVersion: number | null;
};
export type VerificationResponse = { developmentCode?: string };

export function ProfilePage({
  me,
  onUpdated,
  onDeactivated,
}: {
  me: Me;
  onUpdated: () => void;
  onDeactivated: () => void;
}) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    api<Profile>("/profile")
      .then((value) => {
        if (alive) setProfile(value);
      })
      .catch((cause) => {
        if (alive) setError(errorMessage(cause));
      });
    return () => {
      alive = false;
    };
  }, []);

  if (!profile)
    return (
      <div className="page-loading" role="status">
        {error || "Loading your profile…"}
      </div>
    );
  const update = (value: Profile) => {
    setProfile(value);
    onUpdated();
  };
  return (
    <div className="profile-page">
      <div className="page-heading page-heading--compact">
        <div>
          <div className="eyebrow">ACCOUNT SETTINGS</div>
          <h1>Your profile</h1>
          <p>Keep your personal details and account security up to date.</p>
        </div>
      </div>
      <ProfileIdentity profile={profile} me={me} onUpdated={update} />
      <div className="profile-grid">
        <div className="profile-main">
          <PersonalDetails profile={profile} onUpdated={update} />
          {me.role === "owner" && <ShopSettings onUpdated={onUpdated} />}
        </div>
        <div className="profile-side">
          <SecuritySettings email={profile.email} />
          <EmailSettings profile={profile} onUpdated={update} />
          <AccountOverview me={me} onDeactivated={onDeactivated} />
        </div>
      </div>
    </div>
  );
}
