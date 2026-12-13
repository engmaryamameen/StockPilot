ALTER TABLE shops DROP CONSTRAINT shops_currency_check;
ALTER TABLE shops ADD CONSTRAINT shops_currency_code_check CHECK (currency ~ '^[A-Z]{3}$');
