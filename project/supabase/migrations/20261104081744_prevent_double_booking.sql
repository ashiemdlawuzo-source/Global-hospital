/*
# Prevent double booking

Adds a server-side check function and a partial unique index so that only one
confirmed booking can exist for a given doctor + scheduled time. Cancelled
bookings free the slot because the index only covers status = 'confirmed'.

1. New function
- is_slot_available(p_doctor_id uuid, p_scheduled_at timestamptz): returns true
  if no confirmed booking exists for that doctor at that time.

2. Safety net
- Partial unique index on doctor_bookings (doctor_id, scheduled_at) WHERE
  status = 'confirmed'. This prevents race conditions from creating two
  confirmed bookings for the same slot.
*/

CREATE OR REPLACE FUNCTION is_slot_available(p_doctor_id uuid, p_scheduled_at timestamptz)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT NOT EXISTS (
    SELECT 1 FROM doctor_bookings
    WHERE doctor_id = p_doctor_id
      AND scheduled_at = p_scheduled_at
      AND status = 'confirmed'
  );
$$;

REVOKE EXECUTE ON FUNCTION is_slot_available(uuid, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION is_slot_available(uuid, timestamptz) TO anon, authenticated;

CREATE UNIQUE INDEX IF NOT EXISTS doctor_bookings_unique_confirmed_slot
  ON doctor_bookings (doctor_id, scheduled_at)
  WHERE status = 'confirmed';
