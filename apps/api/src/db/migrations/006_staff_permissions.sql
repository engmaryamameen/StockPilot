ALTER TABLE shop_memberships ADD COLUMN permissions text[] NOT NULL DEFAULT ARRAY['dashboard.view','products.view','products.manage','stock.view','stock.manage','orders.view','orders.manage']::text[];
ALTER TABLE invitations ADD COLUMN permissions text[] NOT NULL DEFAULT ARRAY['dashboard.view','products.view','products.manage','stock.view','stock.manage','orders.view','orders.manage']::text[];
