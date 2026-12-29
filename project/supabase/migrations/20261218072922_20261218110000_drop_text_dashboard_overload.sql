/*
# Remove duplicate text overload of get_doctor_dashboard_bookings

1. Removed functions
- `get_doctor_dashboard_bookings(p_actor_id text)`: two overloads (text and
  uuid) existed with the same name. When the app called the function through
  the Data API, Postgres could not choose a best candidate between them and
  the Doctor Dashboard failed with
  "Could not choose the best candidate function between:
  public.get_doctor_dashboard_bookings(p_actor_id => text),
  public.get_doctor_dashboard_bookings(p_actor_id => uuid)".

2. Kept functions
- `get_doctor_dashboard_bookings(p_actor_id uuid)` is unchanged: SECURITY
  DEFINER, search_path fixed to public, returns ALL booking statuses
  (cancelled included), active bookings (pending/accepted) first newest-first,
  then cancelled/declined/expired newest-first. No new function is created.

3. Security
- EXECUTE stays granted to anon and authenticated on the remaining uuid
  function; no grant changes.

4. Notes
- No changes to bookings, payment, escrow, or cancel logic. The frontend
  passes a UUID string actor id, which Postgres resolves to the single
  remaining uuid overload.
*/

DROP FUNCTION IF EXISTS get_doctor_dashboard_bookings(text);
