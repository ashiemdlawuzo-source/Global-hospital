/*
# Seed sample marketplace data

Plain-English summary: fills the new catalog with 12 products, 8 doctors and
5 pharmacies so the Products, Doctors and Countries pages have content to show.

## 1. Data added
- products: 12 medicines, kits and equipment across 8 countries, each with a picture.
- doctors: 8 doctors across 8 countries with specialties, ratings and consultation prices.
- chemistries: 5 pharmacies, one in each of South Africa, Nigeria, USA, India and Japan.

## 2. Safety
- Each table is only seeded when it is empty, so re-running this migration never duplicates rows.
- No existing data is changed or removed.
*/

INSERT INTO products (name, description, price_pi, image_url, category, stock, country, chemistry_name)
SELECT v.name, v.description, v.price_pi, v.image_url, v.category, v.stock, v.country, v.chemistry_name
FROM (VALUES
  ('Paracetamol 500mg', 'Pain and fever relief tablets, blister pack of 20.', 0.00005::numeric, 'https://images.pexels.com/photos/9742882/pexels-photo-9742882.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'medicine', 240, 'ZA', 'Cape Care Pharmacy'),
  ('Amoxicillin 250mg', 'Broad-spectrum antibiotic capsules. Prescription recommended.', 0.00008::numeric, 'https://images.pexels.com/photos/7034130/pexels-photo-7034130.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'medicine', 120, 'NG', 'Lagos Central Chemist'),
  ('First Aid Kit', 'Comprehensive kit with bandages, gauze, antiseptic wipes and tape.', 0.00012::numeric, 'https://images.pexels.com/photos/5673523/pexels-photo-5673523.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'medical_kit', 60, 'US', 'Eastside Pharmacy'),
  ('Vitamin C 1000mg', 'Immune support tablets with a daily dose of vitamin C.', 0.00003::numeric, 'https://images.pexels.com/photos/13787564/pexels-photo-13787564.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'medicine', 300, 'IN', 'Jaipur Health Chemist'),
  ('Blood Pressure Monitor', 'Digital upper-arm monitor with memory for 90 readings.', 0.00025::numeric, 'https://images.pexels.com/photos/8670204/pexels-photo-8670204.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'equipment', 35, 'DE', NULL),
  ('Digital Thermometer', 'Fast-read digital thermometer for adults and children.', 0.00004::numeric, 'https://images.pexels.com/photos/7722669/pexels-photo-7722669.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'equipment', 80, 'GB', NULL),
  ('Glucose Meter Starter Kit', 'Blood glucose meter with 25 test strips and lancets.', 0.00020::numeric, 'https://images.pexels.com/photos/6823510/pexels-photo-6823510.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'medical_kit', 25, 'JP', 'Tokyo Kenko Drugstore'),
  ('Ibuprofen 400mg', 'Anti-inflammatory tablets for pain and swelling.', 0.00006::numeric, 'https://images.pexels.com/photos/12585200/pexels-photo-12585200.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'medicine', 150, 'ZW', NULL),
  ('Baby Care Kit', 'Essentials for newborns: thermometer, lotion, nail care and brush.', 0.00015::numeric, 'https://images.pexels.com/photos/32950999/pexels-photo-32950999.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'medical_kit', 40, 'GB', NULL),
  ('Insulin Pen Needles (100)', 'Ultra-fine disposable needles for insulin pens.', 0.00007::numeric, 'https://images.pexels.com/photos/7653660/pexels-photo-7653660.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'equipment', 90, 'ZA', 'Cape Care Pharmacy'),
  ('Fingertip Pulse Oximeter', 'Measures blood oxygen and pulse rate in seconds.', 0.00018::numeric, 'https://images.pexels.com/photos/6285400/pexels-photo-6285400.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'equipment', 50, 'US', 'Eastside Pharmacy'),
  ('Cough Syrup 100ml', 'Soothing syrup for dry and chesty coughs.', 0.00004::numeric, 'https://images.pexels.com/photos/10022079/pexels-photo-10022079.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 'medicine', 200, 'NG', 'Lagos Central Chemist')
) AS v(name, description, price_pi, image_url, category, stock, country, chemistry_name)
WHERE NOT EXISTS (SELECT 1 FROM products);

INSERT INTO doctors (name, specialty, image_url, rating, consultation_price_pi, country, available, bio)
SELECT v.name, v.specialty, v.image_url, v.rating, v.price, v.country, v.available, v.bio
FROM (VALUES
  ('Dr. Sarah Smith', 'Cardiology', 'https://images.pexels.com/photos/19601385/pexels-photo-19601385.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 4.9::numeric, 0.00100::numeric, 'ZA', true, 'Heart specialist with 12 years of experience in preventive cardiology and ECG diagnostics.'),
  ('Dr. John Doe', 'General Practice', 'https://images.pexels.com/photos/30269649/pexels-photo-30269649.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 4.7::numeric, 0.00060::numeric, 'ZW', true, 'Family physician focused on routine check-ups, chronic illness and preventive care.'),
  ('Dr. Amina Bello', 'Pharmacy', 'https://images.pexels.com/photos/37272329/pexels-photo-37272329.png?auto=compress&cs=tinysrgb&h=650&w=940', 4.8::numeric, 0.00040::numeric, 'NG', true, 'Clinical pharmacist advising on medication safety, dosage and drug interactions.'),
  ('Dr. Michael Chen', 'Pediatrics', 'https://images.pexels.com/photos/30701542/pexels-photo-30701542.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 4.6::numeric, 0.00080::numeric, 'US', false, 'Pediatrician caring for infants, children and adolescents from birth through age 18.'),
  ('Dr. Priya Raman', 'Neurology', 'https://images.pexels.com/photos/29995629/pexels-photo-29995629.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 4.8::numeric, 0.00300::numeric, 'IN', true, 'Neurologist specialising in epilepsy, migraine and stroke recovery.'),
  ('Dr. Hans Mueller', 'Cardiology', 'https://images.pexels.com/photos/35681211/pexels-photo-35681211.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 4.5::numeric, 0.00220::numeric, 'DE', true, 'Interventional cardiologist with expertise in angioplasty and cardiac rehabilitation.'),
  ('Dr. Yuki Tanaka', 'Dermatology', 'https://images.pexels.com/photos/16160809/pexels-photo-16160809.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 4.7::numeric, 0.00150::numeric, 'JP', true, 'Dermatologist treating skin conditions, allergies and cosmetic concerns.'),
  ('Dr. Oliver James', 'General Practice', 'https://images.pexels.com/photos/27328335/pexels-photo-27328335.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 4.4::numeric, 0.00050::numeric, 'GB', true, 'GP offering same-week appointments, telehealth consultations and referrals.')
) AS v(name, specialty, image_url, rating, price, country, available, bio)
WHERE NOT EXISTS (SELECT 1 FROM doctors);

INSERT INTO chemistries (name, address, country, city, phone, image_url, rating)
SELECT v.name, v.address, v.country, v.city, v.phone, v.image_url, v.rating
FROM (VALUES
  ('Cape Care Pharmacy', '14 Long Street', 'ZA', 'Cape Town', '+27 21 555 0142', 'https://images.pexels.com/photos/17976150/pexels-photo-17976150.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 4.8::numeric),
  ('Lagos Central Chemist', '27 Broad Street', 'NG', 'Lagos', '+234 1 555 0198', 'https://images.pexels.com/photos/18367521/pexels-photo-18367521.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 4.6::numeric),
  ('Eastside Pharmacy', '880 Madison Avenue', 'US', 'New York', '+1 (212) 555 0176', 'https://images.pexels.com/photos/3652750/pexels-photo-3652750.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 4.7::numeric),
  ('Jaipur Health Chemist', '12 MI Road', 'IN', 'Jaipur', '+91 141 555 0123', 'https://images.pexels.com/photos/19943230/pexels-photo-19943230.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 4.5::numeric),
  ('Tokyo Kenko Drugstore', '3-2-1 Shinjuku', 'JP', 'Tokyo', '+81 3 5555 0167', 'https://images.pexels.com/photos/32459962/pexels-photo-32459962.jpeg?auto=compress&cs=tinysrgb&h=650&w=940', 4.9::numeric)
) AS v(name, address, country, city, phone, image_url, rating)
WHERE NOT EXISTS (SELECT 1 FROM chemistries);
