# Project memory

## Product intent & audience

- Multi-seller medicine marketplace; buyers browse pharmacy products, pay with Pi cryptocurrency (escrow-held).
- Sellers are pharmacies (verified badges, ratings, locations); doctors are a second participant type with a booking flow (My Bookings + Doctor Dashboard).
- Admin role exists via `pi-admin` = `1` in browser storage (client-side only; no server auth known). Authentication requirements: keep references to identity/secure storage; never store actual credentials or tokens.

## Brand personality & voice

- Trust-focused marketplace tone: green Verified badges, licensed-pharmacy signals, escrow reassurance ("Payment held safely in Escrow").
- Buyer-protective copy (amber warnings for cross-border shipping/customs).

## Visual design & UX direction

- Purple/sky gradient header (established, keep); "Pay with Pi" button styling preserved.
- Product cards: price, seller name + Verified badge, city/country with flag, star rating + sales count.
- Product detail (`/product/:id`): Seller Card (name, verified, country, city, address, rating) + Delivery Box (ships from, courier, delivery time, fee in Pi, pickup, stock country).
- Orders: visual tracking bar (Confirmed → Shipped → Out for Delivery → Delivered); Pi transaction IDs shortened (`e001b...f4b1`) with tap-to-reveal + Copy (copy always full ID).
- Country flag icons throughout; amber customs warning banners.
- Names (doctor/patient) never truncate with ellipsis — wrap up to 2 lines (My Bookings, doctor dashboard).
- Doctor Dashboard booking cards end with large green Accept (check) / red Decline (X) buttons, full-width on mobile, side-by-side on larger screens; "Message Patient" button below on every booking card. My Bookings cards have "Message Doctor".
- Diagnostic/admin boxes (escrow cron last ran) hidden from doctors; admin-only visibility.
- Unread-message badge on Messages icon (header + mobile bottom bar) updates live.

## Decisions, constraints & rationale

- Stack: Vite + React, Tailwind, lucide-react, `@/` alias; no extra UI/icon packages (per `.bolt/prompt`).
- Address capture: Street, City, Postal code fields + country dropdown; Pickup skips street fields. Checkout auto-reports delivery values on field change (fixed stuck-disabled Pay button). Pay enables when delivery method chosen AND (Pickup or valid Courier address). Pi payment flow must not be modified.
- Checkout modal takes `clearOnSuccess` prop; cart drawer and product card/detail callers pass it. Checkout shows subtotal + delivery fee = total in Pi.
- Delivery fee: uniform 0.000019 Pi per product (replaced per-seller 0.5–1.25 Pi), stored in DB; Pi amounts formatted to 6 decimals.
- International orders (seller country ≠ buyer country) show amber 7–14 day customs warning.
- Products page: country filter + "Show local sellers first" and "Near me only" toggles.
- Orders pre-dating seller metadata omit seller lines rather than erroring.
- "Message seller" opens pre-existing chat with that pharmacy.
- Booking chats: each booking has its own private thread (chat header shows booking date/time); threads also appear in Messages inbox labeled by booking. Older bookings (pre-thread) fall back to general chat.
- Doctor Accept auto-sends the patient a message in the booking thread: "Hello, I have accepted your booking for [date] at [time]. Please message me here if you have questions."
- Accept/Decline + messaging implemented as targeted edits to preserve payment/escrow behavior; status badges/countdown untouched (Pending yellow, Accepted orange on dashboard).
- Booking record includes doctor fields directly (no separate interface); supabase query builders used directly (no `ReturnType<typeof supabase.from>` chaining helper, no `.let` in this supabase-js version). Typecheck and build pass.

## Open questions & assumptions

- No server-side auth/account system known — identity appears tracked locally; `pi-admin` browser-storage flag is client-side only and should be confirmed/secured server-side.
- Whether sellers/doctors can self-manage listings is unresolved.
- Uniform 0.000019 Pi fee may be demo pricing — unconfirmed.
- "Near me" assumed to be the selected country filter, not geolocation.
- Platform relationship between pharmacies and doctors not fully mapped.
- Backfilling chat threads for bookings made before the per-booking chat feature is not handled.