/*
# Multi-seller marketplace: seller details on products, delivery info on orders

1. Changes to existing tables
- `products`: new seller columns, filled from the linked pharmacy where possible:
  - `seller_name` (pharmacy name shown to buyers, defaults from chemistries)
  - `seller_country` (2-letter code, defaults from chemistries or products.country)
  - `seller_city` (defaults from chemistries or products.city)
  - `seller_address` (street address of the pharmacy)
  - `seller_rating` (0-5)
  - `seller_sales_count` (completed sales shown as social proof)
  - `is_verified` (true when the pharmacy is a verified licensed seller)
  - `delivery_fee_pi` (delivery cost in Pi, default 1)
  - `delivery_days_min` / `delivery_days_max` (estimated delivery window)
  - `pickup_available` (whether the buyer can collect in person)
  - `stock_location_country` (2-letter code of the warehouse the item ships from)
- `orders`: new delivery columns captured at checkout:
  - `delivery_address` (buyer's delivery address text)
  - `delivery_country` (buyer's 2-letter country code)
  - `delivery_method` ('courier' | 'pickup')
  - `delivery_fee_pi` (delivery cost included in the paid total)
  - `expected_delivery_at` (estimated delivery date shown in order tracking)
  - `items` rows may also carry seller_name, seller_country, delivery_method and delivery_fee_pi.

2. Existing records
- Backfill: seller fields are copied from the pharmacy linked via `chemistry_id`.
  Products without a linked pharmacy keep their country/city and get sensible
  defaults (unverified, 0 sales, 1 Pi delivery fee, 2-3 days).

3. Security
- No new tables. Products keep their existing public-read policy; new columns are
  readable by everyone through the existing grant.
- Orders keep their existing insert-only policy; the new delivery columns are
  included in the INSERT column grant for anon and authenticated.
- `get_my_orders` is recreated to also return the new delivery columns.

4. Notes
1. All statements are idempotent and safe to re-run.
2. Pi payment amounts are unchanged; delivery fee is added to the total before paying.
*/

ALTER TABLE products ADD COLUMN IF NOT EXISTS seller_name text;
ALTER TABLE products ADD COLUMN IF NOT EXISTS seller_country text;
ALTER TABLE products ADD COLUMN IF NOT EXISTS seller_city text NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS seller_address text NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS seller_rating numeric(2,1) NOT NULL DEFAULT 0 CHECK (seller_rating >= 0 AND seller_rating <= 5);
ALTER TABLE products ADD COLUMN IF NOT EXISTS seller_sales_count integer NOT NULL DEFAULT 0 CHECK (seller_sales_count >= 0);
ALTER TABLE products ADD COLUMN IF NOT EXISTS is_verified boolean NOT NULL DEFAULT false;
ALTER TABLE products ADD COLUMN IF NOT EXISTS delivery_fee_pi numeric(14,7) NOT NULL DEFAULT 1 CHECK (delivery_fee_pi >= 0);
ALTER TABLE products ADD COLUMN IF NOT EXISTS delivery_days_min integer NOT NULL DEFAULT 2 CHECK (delivery_days_min >= 0);
ALTER TABLE products ADD COLUMN IF NOT EXISTS delivery_days_max integer NOT NULL DEFAULT 3 CHECK (delivery_days_max >= 0);
ALTER TABLE products ADD COLUMN IF NOT EXISTS pickup_available boolean NOT NULL DEFAULT false;
ALTER TABLE products ADD COLUMN IF NOT EXISTS stock_location_country text;

-- Backfill seller fields from the linked pharmacy
UPDATE products p
SET seller_name = c.name,
    seller_country = c.country,
    seller_city = c.city,
    seller_address = c.address,
    seller_rating = c.rating,
    is_verified = true
FROM chemistries c
WHERE p.chemistry_id = c.id;

-- Sensible defaults for anything still missing
UPDATE products SET seller_name = COALESCE(seller_name, chemistry_name, name);
UPDATE products SET seller_country = COALESCE(NULLIF(seller_country, ''), country);
UPDATE products SET seller_city = COALESCE(NULLIF(seller_city, ''), city);
UPDATE products SET seller_address = COALESCE(NULLIF(seller_address, ''), city);
UPDATE products SET stock_location_country = COALESCE(stock_location_country, seller_country);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_address text NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_country text NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_method text NOT NULL DEFAULT 'courier' CHECK (delivery_method IN ('courier', 'pickup'));
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_fee_pi numeric(14,7) NOT NULL DEFAULT 0 CHECK (delivery_fee_pi >= 0);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS expected_delivery_at date;

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_status_check
  CHECK (status IN ('paid', 'confirmed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'));

GRANT INSERT (actor_id, payment_id, txid, items, total_pi, status, delivery_address, delivery_country, delivery_method, delivery_fee_pi, expected_delivery_at)
  ON orders TO anon, authenticated;

DROP FUNCTION IF EXISTS get_my_orders(uuid);

CREATE FUNCTION get_my_orders(p_actor_id uuid)
RETURNS TABLE (
  id uuid,
  payment_id text,
  txid text,
  items jsonb,
  total_pi numeric,
  status text,
  created_at timestamptz,
  delivery_address text,
  delivery_country text,
  delivery_method text,
  delivery_fee_pi numeric,
  expected_delivery_at date
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT o.id, o.payment_id, o.txid, o.items, o.total_pi, o.status, o.created_at,
         o.delivery_address, o.delivery_country, o.delivery_method, o.delivery_fee_pi,
         o.expected_delivery_at
  FROM orders o
  WHERE o.actor_id = p_actor_id
  ORDER BY o.created_at DESC;
$$;

REVOKE EXECUTE ON FUNCTION get_my_orders(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_my_orders(uuid) TO anon, authenticated;