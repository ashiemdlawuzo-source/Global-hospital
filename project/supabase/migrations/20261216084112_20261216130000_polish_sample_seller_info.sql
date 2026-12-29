/*
# Polish seller info on sample products without a linked pharmacy

1. Tables modified
- `products`: sample rows that had no linked pharmacy (and previously fell back to
  the product name as the seller) get realistic seller names, cities, addresses,
  ratings, sales counts, verification, delivery windows and pickup availability.

2. Existing records
- Only rows where seller_name was auto-filled from the product name are touched.
  User-created products are never modified.

3. Security
- Data-only change; no policy or grant changes.

4. Notes
1. Idempotent: each row is matched by product name, so re-running is safe.
*/

UPDATE products SET seller_name = 'Harare Family Pharmacy', seller_city = 'Harare', seller_address = '42 Samora Machel Avenue', seller_rating = 4.5, seller_sales_count = 310, is_verified = true, pickup_available = true, delivery_fee_pi = 0.5, delivery_days_min = 2, delivery_days_max = 4
WHERE name = 'Ibuprofen 400mg' AND seller_name = name;

UPDATE products SET seller_name = 'London Meds Direct', seller_city = 'London', seller_address = '19 Baker Street', seller_rating = 4.7, seller_sales_count = 890, is_verified = true, pickup_available = true, delivery_fee_pi = 0.75, delivery_days_min = 1, delivery_days_max = 3
WHERE name = 'Digital Thermometer' AND seller_name = name;

UPDATE products SET seller_name = 'London Meds Direct', seller_city = 'London', seller_address = '19 Baker Street', seller_rating = 4.7, seller_sales_count = 890, is_verified = true, pickup_available = true, delivery_fee_pi = 0.75, delivery_days_min = 1, delivery_days_max = 3
WHERE name = 'Baby Care Kit' AND seller_name = name;

UPDATE products SET seller_name = 'Berlin MedTech Store', seller_city = 'Berlin', seller_address = '5 Kurfürstendamm', seller_rating = 4.6, seller_sales_count = 540, is_verified = true, pickup_available = false, delivery_fee_pi = 1.25, delivery_days_min = 3, delivery_days_max = 5
WHERE name = 'Blood Pressure Monitor' AND seller_name = name;