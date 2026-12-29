/*
# Create pharmacy registrations

1. New Table
- `pharmacy_registrations`: pharmacy applications submitted from the Register a pharmacy page.
  - name, phone, photo_url (must start with https://), country (2-letter code), city, full_address
  - map_pin: optional Google Maps link or note, stored as null when left empty
  - status: always starts as 'pending' and is reviewed before the pharmacy goes live
  - created_at: submission time

2. Security
- RLS enabled.
- Visitors (anon and signed-in) may only INSERT, and only with status 'pending'.
- No SELECT, UPDATE, or DELETE is granted, so applicants cannot read or change other applications.

3. Notes
- Approved applications are reviewed outside the app for now.
*/

CREATE TABLE IF NOT EXISTS pharmacy_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  phone text NOT NULL CHECK (char_length(btrim(phone)) BETWEEN 1 AND 30),
  photo_url text NOT NULL CHECK (photo_url LIKE 'https://%' AND char_length(photo_url) <= 2000),
  country text NOT NULL CHECK (char_length(country) = 2),
  city text NOT NULL CHECK (char_length(btrim(city)) BETWEEN 1 AND 80),
  full_address text NOT NULL CHECK (char_length(btrim(full_address)) BETWEEN 1 AND 300),
  map_pin text CHECK (map_pin IS NULL OR char_length(map_pin) <= 500),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE pharmacy_registrations ENABLE ROW LEVEL SECURITY;

GRANT INSERT ON pharmacy_registrations TO anon, authenticated;

DROP POLICY IF EXISTS "insert_pending_pharmacy_registrations" ON pharmacy_registrations;
CREATE POLICY "insert_pending_pharmacy_registrations" ON pharmacy_registrations FOR INSERT
  TO anon, authenticated
  WITH CHECK (status = 'pending');
