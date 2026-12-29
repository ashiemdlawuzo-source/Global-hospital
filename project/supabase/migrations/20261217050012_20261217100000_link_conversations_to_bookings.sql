/*
# Link chat conversations to bookings and store booking labels

1. Tables modified
- `conversations`: two new nullable columns:
  - `booking_id`: the doctor booking this chat belongs to. A booking-specific
    chat points at its row in doctor_bookings; general (non-booking) chats leave
    it NULL. Deleting a booking deletes its chats.
  - `booking_label`: human-readable description shown in the chat header, e.g.
    "Booking 10 Mar, 09:30".
- The old unique constraint (one conversation per patient+provider pair) is
  replaced by one that also includes booking_id, so each booking gets its own
  chat thread while general chats remain unique per provider (NULL booking_id
  does not collide in Postgres unique indexes).

2. Existing records
- Existing conversations keep working: their booking_id stays NULL and they
  continue to match the general chat path.

3. Security
- No policy changes; the new columns inherit existing conversation policies.
- Grants are unchanged because table-level SELECT/INSERT/UPDATE grants already
  cover new columns.

4. Notes
1. Realtime for messages is already enabled and unaffected.
*/

ALTER TABLE conversations ADD COLUMN IF NOT EXISTS booking_id uuid REFERENCES doctor_bookings(id) ON DELETE CASCADE;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS booking_label text NOT NULL DEFAULT '';

ALTER TABLE conversations DROP CONSTRAINT IF EXISTS conversations_unique_pair;
DROP INDEX IF EXISTS conversations_unique_general_pair;
CREATE UNIQUE INDEX IF NOT EXISTS conversations_unique_booking_pair
  ON conversations (patient_id, participant_type, participant_id, booking_id)
  WHERE booking_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS conversations_unique_general_pair
  ON conversations (patient_id, participant_type, participant_id)
  WHERE booking_id IS NULL;