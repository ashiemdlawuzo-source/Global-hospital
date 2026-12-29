/*
# Add locations to doctors and pharmacies, link products to pharmacies

Plain-English summary: every doctor and pharmacy must now have a country, a city and a street address. Products can point to the pharmacy that stocks them, so the app can show where to collect a product and open a chat with that pharmacy.

## 1. Modified tables
- doctors: new columns city, address, location_text (optional map link) and owner_id (the identity of the person who registered the listing).
- chemistries: new columns location_text (optional map link) and owner_id.
- products: new columns city and chemistry_id (the pharmacy that stocks the product).

## 2. Existing records
- Sample doctors receive a placeholder city based on their country. Their street address stays empty until the listing is edited.
- Sample products are linked to the pharmacy with the same name and country, and receive that pharmacy's city.

## 3. Security
- Anyone can register a doctor or pharmacy. The anon and signed-in roles can insert only the listing columns (the rating is set by the database, not the client).
- A new listing must include a country, city, address and owner. This is enforced by a row policy and by a table check.
- The table check is added as NOT VALID, so it applies to new and updated rows only and does not block the existing sample records.

## 4. Notes
1. Existing sample doctors keep an empty address until edited.
2. Row policies and table checks are idempotent and safe to re-run.
*/

ALTER TABLE doctors ADD COLUMN IF NOT EXISTS city text NOT NULL DEFAULT '';
ALTER TABLE doctors ADD COLUMN IF NOT EXISTS address text NOT NULL DEFAULT '';
ALTER TABLE doctors ADD COLUMN IF NOT EXISTS location_text text NOT NULL DEFAULT '';
ALTER TABLE doctors ADD COLUMN IF NOT EXISTS owner_id text;

ALTER TABLE chemistries ADD COLUMN IF NOT EXISTS location_text text NOT NULL DEFAULT '';
ALTER TABLE chemistries ADD COLUMN IF NOT EXISTS owner_id text;

ALTER TABLE products ADD COLUMN IF NOT EXISTS city text NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS chemistry_id uuid REFERENCES chemistries(id) ON DELETE SET NULL;

UPDATE doctors SET city = CASE country
  WHEN 'DE' THEN 'Berlin'
  WHEN 'GB' THEN 'London'
  WHEN 'IN' THEN 'Chennai'
  WHEN 'JP' THEN 'Tokyo'
  WHEN 'NG' THEN 'Lagos'
  WHEN 'US' THEN 'New York'
  WHEN 'ZA' THEN 'Johannesburg'
  WHEN 'ZW' THEN 'Harare'
  ELSE city END
WHERE city = '';

UPDATE products p SET chemistry_id = c.id, city = c.city
FROM chemistries c
WHERE p.chemistry_id IS NULL
  AND p.chemistry_name IS NOT NULL
  AND p.chemistry_name = c.name
  AND p.country = c.country;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'doctors_location_required') THEN
    ALTER TABLE doctors ADD CONSTRAINT doctors_location_required
      CHECK (char_length(trim(city)) > 0 AND char_length(trim(address)) > 0) NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chemistries_location_required') THEN
    ALTER TABLE chemistries ADD CONSTRAINT chemistries_location_required
      CHECK (char_length(trim(city)) > 0 AND char_length(trim(address)) > 0) NOT VALID;
  END IF;
END $$;

GRANT INSERT (name, specialty, image_url, consultation_price_pi, country, city, address, location_text, bio, owner_id)
  ON doctors TO anon, authenticated;
GRANT INSERT (name, address, country, city, phone, image_url, location_text, owner_id)
  ON chemistries TO anon, authenticated;

DROP POLICY IF EXISTS "insert_doctor_with_location" ON doctors;
CREATE POLICY "insert_doctor_with_location" ON doctors FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(trim(name)) > 0
    AND char_length(country) = 2
    AND char_length(trim(city)) > 0
    AND char_length(trim(address)) > 0
    AND char_length(coalesce(owner_id, '')) > 0
  );

DROP POLICY IF EXISTS "insert_pharmacy_with_location" ON chemistries;
CREATE POLICY "insert_pharmacy_with_location" ON chemistries FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(trim(name)) > 0
    AND char_length(country) = 2
    AND char_length(trim(city)) > 0
    AND char_length(trim(address)) > 0
    AND char_length(coalesce(owner_id, '')) > 0
  );
