/*
# Sync the uuid overload of get_doctor_dashboard_bookings

1. Modified functions
- `get_doctor_dashboard_bookings(p_actor_id uuid)`: an older overload of the
  dashboard function still filtered to pending/accepted only and sorted oldest
  first. It is recreated to match the text overload exactly: ALL statuses,
  newest first, cancelled/declined/expired pushed to the bottom but visible.

2. Security
- Same EXECUTE grants as before (anon, authenticated); recreated because
  CREATE OR REPLACE cannot change an existing signature's body in place here.

3. Notes
- The frontend always passes a string, which Postgres resolves to the text
  overload; this keeps the two overloads consistent.
*/

DROP FUNCTION IF EXISTS get_doctor_dashboard_bookings(uuid);

CREATE FUNCTION get_doctor_dashboard_bookings(p_actor_id uuid)
RETURNS TABLE (
  id uuid,
  doctor_name text,
  doctor_id uuid,
  doctor_country text,
  patient_id text,
  patient_name text,
  scheduled_at timestamptz,
  txid text,
  amount_pi numeric,
  status text,
  escrow_status text,
  expires_at timestamptz,
  created_at timestamptz
)
LANGUAGE sql
STABLE
AS $$
SELECT b.id, d.name, d.id, d.country, b.actor_id::text, b.patient_name,
       b.scheduled_at, b.txid, b.amount_pi, b.status, b.escrow_status,
       b.expires_at, b.created_at
FROM doctor_bookings b
JOIN doctors d ON d.id = b.doctor_id
WHERE d.owner_id = p_actor_id::text
ORDER BY
  (b.status IN ('pending', 'accepted')) DESC,
  b.created_at DESC;
$$;

GRANT EXECUTE ON FUNCTION get_doctor_dashboard_bookings(uuid)
  TO anon, authenticated;
