/*
# Set all product delivery fees to 0.000019 Pi

1. Tables modified
- `products`: every product's `delivery_fee_pi` is set to 0.000019 (the flat
  marketplace-wide delivery rate), replacing the previous per-seller fees
  (0.5, 0.75, 1, 1.25 Pi).

2. Existing records
- All product rows get the same fee. No rows are added or removed.

3. Security
- Data-only change; no policy or grant changes.

4. Notes
1. Idempotent: re-running produces the same result.
*/

UPDATE products SET delivery_fee_pi = 0.000019;