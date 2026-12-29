/*
# Create marketplace tables: products, chemistries, doctors, doctor bookings

Plain-English summary: adds the catalog of medicines and medical kits, the
list of pharmacies (chemistries), the list of doctors, and a table that stores
doctor consultation bookings after Pi payment.

## 1. New tables
- products: medicines, medical kits and equipment with price in Pi (7 decimals),
  picture, country (2-letter ISO code), stock count and the pharmacy that stocks it.
- chemistries: pharmacies by country and city, with address, phone, picture and rating.
- doctors: specialist profiles with specialty, picture, rating, consultation price,
  country, availability flag and short bio.
- doctor_bookings: one row per paid consultation request (doctor, patient name,
  chosen date and time, Pi payment id and transaction id, amount).

## 2. Security
- Row level security is enabled on all four tables.
- Anyone (anon and signed-in users) can read products, chemistries and doctors.
- Anyone can insert a booking, but only for a doctor marked as available. Bookings
  cannot be read back or changed from the app.
- No UPDATE or DELETE access is granted to any role.

## 3. Notes
- Stock is displayed but not decremented automatically yet.
- Prices are stored with 7 decimal places to match Pi's precision.
*/

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  price_pi numeric(14,7) NOT NULL CHECK (price_pi >= 0),
  image_url text NOT NULL,
  category text NOT NULL CHECK (category IN ('medicine', 'medical_kit', 'equipment')),
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  country text NOT NULL CHECK (char_length(country) = 2),
  chemistry_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chemistries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  address text NOT NULL,
  country text NOT NULL CHECK (char_length(country) = 2),
  city text NOT NULL,
  phone text NOT NULL DEFAULT '',
  image_url text NOT NULL,
  rating numeric(2,1) NOT NULL DEFAULT 0 CHECK (rating >= 0 AND rating <= 5),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS doctors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  specialty text NOT NULL,
  image_url text NOT NULL,
  rating numeric(2,1) NOT NULL DEFAULT 0 CHECK (rating >= 0 AND rating <= 5),
  consultation_price_pi numeric(14,7) NOT NULL CHECK (consultation_price_pi >= 0),
  country text NOT NULL CHECK (char_length(country) = 2),
  available boolean NOT NULL DEFAULT true,
  bio text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS doctor_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES doctors(id) ON DELETE RESTRICT,
  patient_name text NOT NULL CHECK (char_length(patient_name) BETWEEN 1 AND 120),
  scheduled_at timestamptz NOT NULL,
  payment_id text NOT NULL CHECK (char_length(payment_id) > 0),
  txid text,
  amount_pi numeric(14,7) NOT NULL CHECK (amount_pi >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS products_country_idx ON products (country);
CREATE INDEX IF NOT EXISTS chemistries_country_idx ON chemistries (country);
CREATE INDEX IF NOT EXISTS doctors_country_idx ON doctors (country);
CREATE INDEX IF NOT EXISTS doctor_bookings_doctor_idx ON doctor_bookings (doctor_id);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE chemistries ENABLE ROW LEVEL SECURITY;
ALTER TABLE doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE doctor_bookings ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON products, chemistries, doctors TO anon, authenticated;
GRANT INSERT ON doctor_bookings TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_products" ON products;
CREATE POLICY "public_read_products" ON products FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_chemistries" ON chemistries;
CREATE POLICY "public_read_chemistries" ON chemistries FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_doctors" ON doctors;
CREATE POLICY "public_read_doctors" ON doctors FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "insert_booking_for_available_doctor" ON doctor_bookings;
CREATE POLICY "insert_booking_for_available_doctor" ON doctor_bookings FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM doctors d WHERE d.id = doctor_id AND d.available = true)
  );
