CREATE TABLE auth_rate_limits (
  key_hash text PRIMARY KEY,
  attempts integer NOT NULL DEFAULT 0,
  window_started_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX auth_rate_limits_window_idx ON auth_rate_limits(window_started_at);
CREATE INDEX products_shop_name_id_idx ON products(shop_id, name, id) WHERE archived_at IS NULL;
CREATE INDEX orders_shop_created_id_idx ON orders(shop_id, created_at DESC, id DESC);
