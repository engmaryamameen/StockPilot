import { useEffect, useState, type FormEvent } from "react";
import { Store } from "lucide-react";
import { api, send } from "../../api/client";
import {
  ProfileError,
  ProfileSection,
  useProfileAction,
} from "./profileActions";

type ShopDetails = {
  name: string;
  currency: string;
  contactEmail: string;
  phone: string;
  address: string;
};

export function ShopSettings({ onUpdated }: { onUpdated: () => void }) {
  const [saved, setSaved] = useState<ShopDetails | null>(null);
  const [draft, setDraft] = useState<ShopDetails | null>(null);
  const [loadError, setLoadError] = useState("");
  const { busy, error, run } = useProfileAction();

  useEffect(() => {
    let active = true;
    api<ShopDetails>("/shop")
      .then((value) => {
        if (active) {
          setSaved(value);
          setDraft(value);
        }
      })
      .catch((cause: Error) => {
        if (active) setLoadError(cause.message);
      });
    return () => {
      active = false;
    };
  }, []);

  function change(field: keyof ShopDetails, value: string) {
    setDraft((current) => (current ? { ...current, [field]: value } : current));
  }

  function save(event: FormEvent) {
    event.preventDefault();
    if (!draft) return;
    void run(
      () => send<ShopDetails>("/shop", draft, "PATCH"),
      "Shop details saved.",
      (value) => {
        setSaved(value);
        setDraft(value);
        onUpdated();
      },
    );
  }

  return (
    <ProfileSection
      id="shop-settings-heading"
      title="Shop details"
      description="Keep the details your team uses for this workspace up to date."
      icon={<Store size={20} />}
    >
      <ProfileError message={loadError || error} />
      {draft ? (
        <form className="profile-form" onSubmit={save}>
          <label className="field">
            <span>Shop name</span>
            <input
              value={draft.name}
              onChange={(event) => change("name", event.target.value)}
              maxLength={120}
              required
            />
          </label>
          <label className="field">
            <span>Contact email (optional)</span>
            <input
              type="email"
              value={draft.contactEmail}
              onChange={(event) => change("contactEmail", event.target.value)}
              maxLength={254}
              autoComplete="email"
            />
          </label>
          <label className="field">
            <span>Phone (optional)</span>
            <input
              type="tel"
              value={draft.phone}
              onChange={(event) => change("phone", event.target.value)}
              maxLength={40}
              autoComplete="tel"
            />
          </label>
          <label className="field">
            <span>Address (optional)</span>
            <textarea
              value={draft.address}
              onChange={(event) => change("address", event.target.value)}
              maxLength={300}
              rows={2}
              autoComplete="street-address"
            />
          </label>
          <div className="shop-currency-note">
            <span>Currency</span>
            <strong>{draft.currency}</strong>
            <small>
              Fixed for this shop so existing prices and orders retain their
              meaning.
            </small>
          </div>
          <div className="profile-form-footer">
            <button
              className="primary"
              disabled={
                busy ||
                !draft.name.trim() ||
                JSON.stringify(draft) === JSON.stringify(saved)
              }
            >
              {busy ? "Saving…" : "Save shop details"}
            </button>
          </div>
        </form>
      ) : !loadError ? (
        <p className="profile-loading" role="status">
          Loading shop details…
        </p>
      ) : null}
    </ProfileSection>
  );
}
