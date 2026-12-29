/*
# Return doctor id, doctor country and patient id from booking queries

1. Functions modified
- `get_my_bookings`: now also returns `doctor_id` and `doctor_country` so the
  patient's booking card can open a chat with the right doctor.
- `get_doctor_dashboard_bookings`: now also returns `doctor_id`,
  `doctor_country` and `patient_id` so the doctor's dashboard can open a chat
  with the right patient and send the acceptance notice from the doctor.

2. Security
- Both functions keep their existing SECURITY DEFINER, owner-scoped behavior
  and grants. Only new output columns were added.

3. Notes
1. Idempotent drop + recreate pattern as used by earlier migrations.
*/

DROP FUNCTION IF EXISTS get_my_bookings(uuid);

CREATE FUNCTION get_my_bookings(p_actor_id uuid)
RETURNS TABLE (
  id uuid,
  doctor_name text,
  doctor_id uuid,
  doctor_country text,
  patient_name text,
  scheduled_at timestamptz,
  txid text,
  amount_pi numeric,
  status text,
  escrow_status text,
  expires_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT b.id, d.name, d.id, d.country, b.patient_name, b.scheduled_at, b.txid,
         b.amount_pi, b.status, b.escrow_status, b.expires_at
  FROM doctor_bookings b
  JOIN doctors d ON d.id = b.doctor_id
  WHERE b.actor_id = p_actor_id
  ORDER BY b.scheduled_at DESC;
$$;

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
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT b.id, d.name, d.id, d.country, b.actor_id::text, b.patient_name,
         b.scheduled_at, b.txid, b.amount_pi, b.status, b.escrow_status,
         b.expires_at, b.created_at
  FROM doctor_bookings b
  JOIN doctors d ON d.id = b.doctor_id
  WHERE d.owner_id = p_actor_id::text
    AND b.status IN ('pending', 'accepted')
  ORDER BY b.created_at ASC;
$$;

REVOKE EXECUTE ON FUNCTION get_my_bookings(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_my_bookings(uuid) TO anon, authenticated;
REVOKE EXECUTE ON FUNCTION get_doctor_dashboard_bookings(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_doctor_dashboard_bookings(uuid) TO anon, authenticated;