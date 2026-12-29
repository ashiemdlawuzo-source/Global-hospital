/*
# Enable pg_cron + schedule escrow expiration job every 10 minutes

1. Enables pg_cron extension
2. Creates escrow_cron_logs table to record each cron run
3. Updates process_escrow_expirations to write a log row each invocation
4. Schedules the function to run every 10 minutes via cron.schedule
5. Adds get_escrow_cron_status() so the app can display last-run info

## Security
- escrow_cron_logs is readable by anon + authenticated
- get_escrow_cron_status() granted to anon + authenticated
*/

-- Enable pg_cron
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;

-- Log table
CREATE TABLE IF NOT EXISTS escrow_cron_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ran_at timestamptz NOT NULL DEFAULT now(),
  expired_count integer NOT NULL DEFAULT 0,
  released_count integer NOT NULL DEFAULT 0,
  success boolean NOT NULL DEFAULT true,
  error_message text
);

ALTER TABLE escrow_cron_logs ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON escrow_cron_logs TO anon, authenticated;

DROP POLICY IF EXISTS "select_escrow_cron_logs" ON escrow_cron_logs;
CREATE POLICY "select_escrow_cron_logs" ON escrow_cron_logs FOR SELECT
  TO anon, authenticated USING (true);

-- Updated process_escrow_expirations: logs each run
CREATE OR REPLACE FUNCTION process_escrow_expirations()
RETURNS TABLE (processed_id uuid, action text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row record;
  v_expired_count integer := 0;
  v_released_count integer := 0;
  v_log_id uuid;
BEGIN
  -- Auto-expire: pending bookings past deadline with no doctor response
  FOR v_row IN
    SELECT id FROM doctor_bookings
    WHERE status = 'pending' AND expires_at < now()
  LOOP
    UPDATE doctor_bookings
    SET status = 'expired', escrow_status = 'refunded', escrow_released_at = now()
    WHERE id = v_row.id;
    v_expired_count := v_expired_count + 1;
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
    v_released_count := v_released_count + 1;
    processed_id := v_row.id;
    action := 'released';
    RETURN NEXT;
  END LOOP;

  -- Log this run
  INSERT INTO escrow_cron_logs (expired_count, released_count, success)
  VALUES (v_expired_count, v_released_count, true)
  RETURNING id INTO v_log_id;

END;
$$;

REVOKE EXECUTE ON FUNCTION process_escrow_expirations() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION process_escrow_expirations() TO anon, authenticated, service_role;

-- Function for the app to check last cron run
CREATE OR REPLACE FUNCTION get_escrow_cron_status()
RETURNS TABLE (
  last_ran_at timestamptz,
  expired_count integer,
  released_count integer,
  success boolean,
  error_message text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT ran_at, expired_count, released_count, success, error_message
  FROM escrow_cron_logs
  ORDER BY ran_at DESC
  LIMIT 1;
$$;

REVOKE EXECUTE ON FUNCTION get_escrow_cron_status() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_escrow_cron_status() TO anon, authenticated;

-- Unschedule existing job if present, then schedule every 10 minutes
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'escrow-expiration-job') THEN
    PERFORM cron.unschedule('escrow-expiration-job');
  END IF;
END $$;

SELECT cron.schedule(
  'escrow-expiration-job',
  '*/10 * * * *',
  $$SELECT process_escrow_expirations();$$
);
