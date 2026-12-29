/*
# Hospital Escrow + 12 Hour Doctor Accept/Decline System

Changes the booking flow so that Pi payments go to an escrow holding state
rather than directly to the doctor. The doctor has 12 hours to accept or
decline. If the doctor does nothing, the booking auto-expires and the escrow
is refunded. If the doctor accepts and 12 hours pass without patient cancel,
the escrow is released to the doctor.

## 1. Changes to doctor_bookings table
- Add `escrow_status` text: 'held' | 'released' | 'refunded' (default 'held')
- Add `expires_at` timestamptz: deadline for doctor response (created_at + 12h)
- Add `escrow_released_at` timestamptz: when escrow was released/refunded
- Expand `status` CHECK to include new statuses

## 2. New/updated functions
- `is_slot_available` — checks pending + accepted + confirmed
- `cancel_booking` — patient cancel on pending/accepted, escrow refunded
- `accept_booking` — doctor accepts
- `decline_booking` — doctor declines, escrow refunded
- `process_escrow_expirations` — cron job: auto-expire and auto-confirm
- `get_my_bookings` — returns escrow_status, expires_at (dropped & recreated)
- `get_doctor_dashboard_bookings` — pending+accepted for doctor owner

## 3. Security
- All functions SECURITY DEFINER, revoked from PUBLIC, granted to anon+authenticated
*/

-- Add escrow columns
ALTER TABLE doctor_bookings ADD COLUMN IF NOT EXISTS escrow_status text NOT NULL DEFAULT 'held';
ALTER TABLE doctor_bookings ADD COLUMN IF NOT EXISTS expires_at timestamptz;
ALTER TABLE doctor_bookings ADD COLUMN IF NOT EXISTS escrow_released_at timestamptz;

-- Update escrow_status constraint
ALTER TABLE doctor_bookings DROP CONSTRAINT IF EXISTS doctor_bookings_escrow_status_check;
ALTER TABLE doctor_bookings ADD CONSTRAINT doctor_bookings_escrow_status_check
  CHECK (escrow_status IN ('held', 'released', 'refunded'));

-- Update status constraint to include new statuses
ALTER TABLE doctor_bookings DROP CONSTRAINT IF EXISTS doctor_bookings_status_check;
ALTER TABLE doctor_bookings ADD CONSTRAINT doctor_bookings_status_check
  CHECK (status IN ('pending', 'accepted', 'declined', 'confirmed', 'cancelled', 'expired', 'completed'));

-- Backfill expires_at for existing rows
UPDATE doctor_bookings
SET expires_at = created_at + interval '12 hours'
WHERE expires_at IS NULL;

-- Drop and recreate the partial unique index for slot uniqueness
DROP INDEX IF EXISTS doctor_bookings_unique_confirmed_slot;
CREATE UNIQUE INDEX IF NOT EXISTS doctor_bookings_unique_active_slot
  ON doctor_bookings (doctor_id, scheduled_at)
  WHERE status IN ('pending', 'accepted', 'confirmed');

-- Index for cron expiration queries
CREATE INDEX IF NOT EXISTS doctor_bookings_expires_at_idx
  ON doctor_bookings (expires_at)
  WHERE status IN ('pending', 'accepted');

-- Index for doctor dashboard queries
CREATE INDEX IF NOT EXISTS doctor_bookings_doctor_status_idx
  ON doctor_bookings (doctor_id, status);

-- Updated is_slot_available: slot is taken if a pending/accepted/confirmed booking exists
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
      AND status IN ('pending', 'accepted', 'confirmed')
  );
$$;

REVOKE EXECUTE ON FUNCTION is_slot_available(uuid, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION is_slot_available(uuid, timestamptz) TO anon, authenticated;

-- Updated cancel_booking: patient cancels within 12h
CREATE OR REPLACE FUNCTION cancel_booking(p_booking_id uuid, p_actor_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_current_status text;
  v_row_actor_id uuid;
BEGIN
  SELECT status, actor_id INTO v_current_status, v_row_actor_id
  FROM doctor_bookings WHERE id = p_booking_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;

  IF v_row_actor_id IS DISTINCT FROM p_actor_id THEN
    RAISE EXCEPTION 'Not allowed to cancel this booking';
  END IF;

  IF v_current_status = 'cancelled' THEN
    RETURN 'cancelled';
  END IF;

  IF v_current_status NOT IN ('pending', 'accepted', 'confirmed') THEN
    RAISE EXCEPTION 'Only pending or accepted bookings can be cancelled';
  END IF;

  UPDATE doctor_bookings
  SET status = 'cancelled', escrow_status = 'refunded', escrow_released_at = now()
  WHERE id = p_booking_id;

  RETURN 'cancelled';
END;
$$;

REVOKE EXECUTE ON FUNCTION cancel_booking(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION cancel_booking(uuid, uuid) TO anon, authenticated;

-- Doctor accepts a booking
CREATE OR REPLACE FUNCTION accept_booking(p_booking_id uuid, p_actor_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_current_status text;
  v_doctor_owner_id text;
BEGIN
  SELECT b.status, d.owner_id INTO v_current_status, v_doctor_owner_id
  FROM doctor_bookings b
  JOIN doctors d ON d.id = b.doctor_id
  WHERE b.id = p_booking_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;

  IF v_doctor_owner_id IS DISTINCT FROM p_actor_id::text THEN
    RAISE EXCEPTION 'Not allowed to manage this booking';
  END IF;

  IF v_current_status != 'pending' THEN
    RAISE EXCEPTION 'Only pending bookings can be accepted';
  END IF;

  UPDATE doctor_bookings SET status = 'accepted' WHERE id = p_booking_id;
  RETURN 'accepted';
END;
$$;

REVOKE EXECUTE ON FUNCTION accept_booking(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION accept_booking(uuid, uuid) TO anon, authenticated;

-- Doctor declines a booking — frees the slot and refunds escrow
CREATE OR REPLACE FUNCTION decline_booking(p_booking_id uuid, p_actor_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_current_status text;
  v_doctor_owner_id text;
BEGIN
  SELECT b.status, d.owner_id INTO v_current_status, v_doctor_owner_id
  FROM doctor_bookings b
  JOIN doctors d ON d.id = b.doctor_id
  WHERE b.id = p_booking_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found';
  END IF;

  IF v_doctor_owner_id IS DISTINCT FROM p_actor_id::text THEN
    RAISE EXCEPTION 'Not allowed to manage this booking';
  END IF;

  IF v_current_status != 'pending' THEN
    RAISE EXCEPTION 'Only pending bookings can be declined';
  END IF;

  UPDATE doctor_bookings
  SET status = 'declined', escrow_status = 'refunded', escrow_released_at = now()
  WHERE id = p_booking_id;

  RETURN 'declined';
END;
$$;

REVOKE EXECUTE ON FUNCTION decline_booking(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION decline_booking(uuid, uuid) TO anon, authenticated;

-- Cron-called function: process escrow expirations
CREATE OR REPLACE FUNCTION process_escrow_expirations()
RETURNS TABLE (processed_id uuid, action text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row record;
BEGIN
  -- Auto-expire: pending bookings past deadline with no doctor response
  FOR v_row IN
    SELECT id FROM doctor_bookings
    WHERE status = 'pending' AND expires_at < now()
  LOOP
    UPDATE doctor_bookings
    SET status = 'expired', escrow_status = 'refunded', escrow_released_at = now()
    WHERE id = v_row.id;
    processed_id := v_row.id;
    action := 'expired';
    RETURN NEXT;
  END LOOP;

  -- Auto-confirm: accepted bookings past deadline — release escrow to doctor
  FOR v_row IN
    SELECT id FROM doctor_bookings
    WHERE status = 'accepted' AND expires_at < now()
  LOOP
    UPDATE doctor_bookings
    SET status = 'confirmed', escrow_status = 'released', escrow_released_at = now()
    WHERE id = v_row.id;
    processed_id := v_row.id;
    action := 'released';
    RETURN NEXT;
  END LOOP;
END;
$$;

REVOKE EXECUTE ON FUNCTION process_escrow_expirations() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION process_escrow_expirations() TO anon, authenticated, service_role;

-- Drop and recreate get_my_bookings with new columns
DROP FUNCTION IF EXISTS get_my_bookings(uuid);
CREATE FUNCTION get_my_bookings(p_actor_id uuid)
RETURNS TABLE (
  id uuid,
  doctor_name text,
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
  SELECT b.id, d.name, b.patient_name, b.scheduled_at, b.txid, b.amount_pi,
         b.status, b.escrow_status, b.expires_at
  FROM doctor_bookings b
  JOIN doctors d ON d.id = b.doctor_id
  WHERE b.actor_id = p_actor_id
  ORDER BY b.scheduled_at DESC;
$$;

REVOKE EXECUTE ON FUNCTION get_my_bookings(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_my_bookings(uuid) TO anon, authenticated;

-- Doctor dashboard: get pending + accepted bookings for doctors owned by this actor
CREATE OR REPLACE FUNCTION get_doctor_dashboard_bookings(p_actor_id uuid)
RETURNS TABLE (
  id uuid,
  doctor_name text,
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
  SELECT b.id, d.name, b.patient_name, b.scheduled_at, b.txid, b.amount_pi,
         b.status, b.escrow_status, b.expires_at, b.created_at
  FROM doctor_bookings b
  JOIN doctors d ON d.id = b.doctor_id
  WHERE d.owner_id = p_actor_id::text
    AND b.status IN ('pending', 'accepted')
  ORDER BY b.created_at ASC;
$$;

REVOKE EXECUTE ON FUNCTION get_doctor_dashboard_bookings(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_doctor_dashboard_bookings(uuid) TO anon, authenticated;
