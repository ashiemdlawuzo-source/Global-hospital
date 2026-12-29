/*
# Add per-visitor bookings and orders history

Plain-English summary: visitors have no sign-in, so each browser gets a private
anonymous ID. Bookings and orders are tagged with that ID so the "My Bookings" and
"My Orders" pages only show a visitor their own records.

1. Changes to existing tables
- `doctor_bookings` gets `actor_id` (the browser's anonymous ID; existing rows stay empty and will not appear in history).
- `doctor_bookings` gets `status` (confirmed, completed, cancelled). New bookings default to `confirmed`.

2. New tables
- `orders`: one row per paid Pi purchase from the cart or Buy Now. Stores the visitor's ID, Pi payment ID, transaction ID, the purchased items as JSON, total amount in Pi, status and time.

3. Security
- RLS enabled on `orders`.
- Anonymous visitors may INSERT orders and bookings (existing booking insert policy is unchanged).
- Nobody can read the tables directly. Reads go through two read-only functions, `get_my_bookings` and `get_my_orders`, which return only rows matching the ID passed in.

4. Important notes
- The ID is random and kept only in the visitor's browser, so history is per browser/device.
- Orders are recorded after Pi reports a successful payment, matching how bookings are already saved.
*/

ALTER TABLE doctor_bookings ADD COLUMN IF NOT EXISTS actor_id uuid;
ALTER TABLE doctor_bookings ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'confirmed';

ALTER TABLE doctor_bookings DROP CONSTRAINT IF EXISTS doctor_bookings_status_check;
ALTER TABLE doctor_bookings ADD CONSTRAINT doctor_bookings_status_check
  CHECK (status IN ('confirmed', 'completed', 'cancelled'));

CREATE INDEX IF NOT EXISTS doctor_bookings_actor_idx ON doctor_bookings (actor_id, scheduled_at DESC);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL,
  payment_id text NOT NULL UNIQUE,
  txid text,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  total_pi numeric NOT NULL CHECK (total_pi >= 0),
  status text NOT NULL DEFAULT 'paid' CHECK (status IN ('paid', 'shipped', 'delivered', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS orders_actor_idx ON orders (actor_id, created_at DESC);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

GRANT INSERT ON orders TO anon, authenticated;

DROP POLICY IF EXISTS "insert_order" ON orders;
CREATE POLICY "insert_order" ON orders FOR INSERT
  TO anon, authenticated WITH CHECK (status = 'paid');

CREATE OR REPLACE FUNCTION get_my_bookings(p_actor_id uuid)
RETURNS TABLE (
  id uuid,
  doctor_name text,
  patient_name text,
  scheduled_at timestamptz,
  txid text,
  amount_pi numeric,
  status text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT b.id, d.name, b.patient_name, b.scheduled_at, b.txid, b.amount_pi, b.status
  FROM doctor_bookings b
  JOIN doctors d ON d.id = b.doctor_id
  WHERE b.actor_id = p_actor_id
  ORDER BY b.scheduled_at DESC;
$$;

CREATE OR REPLACE FUNCTION get_my_orders(p_actor_id uuid)
RETURNS TABLE (
  id uuid,
  payment_id text,
  txid text,
  items jsonb,
  total_pi numeric,
  status text,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT o.id, o.payment_id, o.txid, o.items, o.total_pi, o.status, o.created_at
  FROM orders o
  WHERE o.actor_id = p_actor_id
  ORDER BY o.created_at DESC;
$$;

REVOKE EXECUTE ON FUNCTION get_my_bookings(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION get_my_orders(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_my_bookings(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION get_my_orders(uuid) TO anon, authenticated;
