/*
# Add cancel booking function

Allows a visitor to cancel their own booking by passing the booking ID and their
anonymous actor ID. The function verifies the booking belongs to that actor before
setting status to 'cancelled'. This avoids granting direct UPDATE access to the
table, since the app has no sign-in and actor_id is a browser-local ID.

1. New functions
- cancel_booking(p_booking_id uuid, p_actor_id uuid): sets status to 'cancelled'
  only if the row's actor_id matches p_actor_id. Returns the new status or an error.

2. Security
- SECURITY DEFINER, revoked from PUBLIC, granted to anon + authenticated.
- No direct UPDATE grant on doctor_bookings is added.
*/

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

  IF v_current_status = 'completed' THEN
    RAISE EXCEPTION 'Completed bookings cannot be cancelled';
  END IF;

  UPDATE doctor_bookings SET status = 'cancelled' WHERE id = p_booking_id;
  RETURN 'cancelled';
END;
$$;

REVOKE EXECUTE ON FUNCTION cancel_booking(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION cancel_booking(uuid, uuid) TO anon, authenticated;
