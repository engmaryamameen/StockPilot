ALTER TABLE users ADD COLUMN deactivated_at timestamptz;
ALTER TABLE users ADD COLUMN auth_version integer NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN avatar_bytes bytea;
ALTER TABLE users ADD COLUMN avatar_type text;
ALTER TABLE users ADD COLUMN avatar_updated_at timestamptz;
CREATE TABLE account_verifications (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose text NOT NULL CHECK (purpose IN ('password', 'email')),
  code_hash text NOT NULL,
  pending_email text,
  attempts integer NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  requested_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, purpose)
);
