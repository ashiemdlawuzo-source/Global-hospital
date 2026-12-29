/*
# Public read access for approved pharmacies

1. Modified Tables
- `pharmacy_registrations`: anonymous and signed-in visitors can now read rows.

2. Security
- Read access is granted only on the public-facing columns: id, name, photo_url, country, city, full_address, created_at.
- Phone number, map pin, and status stay hidden from the public API.
- A SELECT policy limits visible rows to status = 'approved'. Pending and rejected applications are never shown.
- Existing INSERT grant and insert policy are unchanged.
*/

GRANT SELECT (id, name, photo_url, country, city, full_address, created_at)
  ON pharmacy_registrations TO anon, authenticated;

DROP POLICY IF EXISTS "public_select_approved_pharmacies" ON pharmacy_registrations;
CREATE POLICY "public_select_approved_pharmacies"
  ON pharmacy_registrations FOR SELECT
  TO anon, authenticated
  USING (status = 'approved');
