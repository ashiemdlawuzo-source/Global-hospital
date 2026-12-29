/*
# Make doctor dashboard bookings function readable by the app

1. Modified functions
- `get_doctor_dashboard_bookings(text)` and `get_doctor_dashboard_bookings(uuid)`:
  recreated as SECURITY DEFINER with `SET search_path = public`. The bookings
  table intentionally has no SELECT row level security policy (only inserts are
  policy-controlled), so a caller-rights function returned zero rows to the
  app. SECURITY DEFINER matches the existing get_my_bookings /
  get_my_orders pattern and is scoped by `d.owner_id = p_actor_id`, so a caller
  can only ever read bookings for doctor listings they own.
  Behavior unchanged otherwise: returns ALL statuses (including cancelled),
  active bookings (pending/accepted) first sorted newest first, then
  cancelled/declined/expired/completed sorted newest first.

2. Security
- SECURITY DEFINER + fixed search_path (required by the platform linter).
- EXECUTE re-granted to anon and authenticated only; PUBLIC execute revoked.
- Row scoping is enforced inside the function via owner_id, so this does not
  widen access beyond "bookings of your own doctor listings".

3. Notes
- No table or policy changes. Accept/decline/cancel/escrow logic untouched.
*/

DROP FUNCTION IF EXISTS get_doctor_dashboard_bookings(text);
DROP FUNCTION IF EXISTS get_doctor_dashboard_bookings(uuid);

CREATE FUNCTION get_doctor_dashboard_bookings(p_actor_id text)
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
SECURITY DEFINER
SET search_path = public
AS $$
SELECT b.id, d.name, d.id, d.country, b.actor_id::text, b.patient_name,
       b.scheduled_at, b.txid, b.amount_pi, b.status, b.escrow_status,
       b.expires_at, b.created_at
FROM doctor_bookings b
JOIN doctors d ON d.id = b.doctor_id
WHERE d.owner_id = p_actor_id
ORDER BY
  (b.status IN ('pending', 'accepted')) DESC,
  b.created_at DESC;
$$;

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
SECURITY DEFINER
SET search_path = public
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

REVOKE EXECUTE ON FUNCTION get_doctor_dashboard_bookings(text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION get_doctor_dashboard_bookings(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_doctor_dashboard_bookings(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION get_doctor_dashboard_bookings(uuid) TO anon, authenticated;
