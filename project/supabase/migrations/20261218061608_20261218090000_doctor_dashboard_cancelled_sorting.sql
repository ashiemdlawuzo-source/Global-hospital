/*
# Doctor dashboard: show cancelled bookings, newest first

1. Modified functions
- `get_doctor_dashboard_bookings(p_actor_id text)`
  - Now returns ALL booking statuses (pending, accepted, confirmed, completed,
    declined, cancelled, expired) instead of only pending/accepted. Previously a
    booking cancelled by the patient disappeared from the doctor's dashboard.
  - Returns the same columns as before (id, doctor name/id/country, patient_id,
    patient_name, scheduled_at, txid, amount_pi, status, escrow_status,
    expires_at, created_at). No signature change, so no frontend type change.
  - Sort order: newest booking first (created_at DESC). Cancelled, declined and
    expired bookings are pushed to the bottom, still visible, newest first
    within their group.

2. Security
- RLS unchanged. The function keeps its existing EXECUTE grants
  (anon, authenticated, service_role) since it is recreated with the same
  signature; EXECUTE is re-granted defensively in case of drift.

3. Notes
- This only affects what the doctor dashboard displays. Escrow, accept/decline,
  cancel and payment logic are untouched.
- The frontend uses the RPC result directly, so cancelled bookings will now
  appear with status 'cancelled' and the dashboard will render a
  "Cancelled by Patient" card.
*/

CREATE OR REPLACE FUNCTION get_doctor_dashboard_bookings(p_actor_id text)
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

GRANT EXECUTE ON FUNCTION get_doctor_dashboard_bookings(text)
  TO anon, authenticated, service_role;
