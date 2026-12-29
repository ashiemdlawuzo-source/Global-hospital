/*
# Create conversations and messages for patient, doctor and pharmacy chat

Plain-English summary: patients can open a chat with a doctor or pharmacy. Each chat is a conversation, and each message is stored in the database. New messages are pushed live to open chat windows.

## 1. New tables
- conversations: one row per patient and provider pair. Holds the patient identity, whether the provider is a doctor or pharmacy, the provider id, the provider country, the last message preview and its time.
- messages: one row per message. Holds the conversation, the sender identity, the sender type (patient, doctor or pharmacy), the text, the time, and whether the other side has read it.

## 2. Security
- Row level security is enabled on both tables.
- The app has no sign-in yet, so every policy applies to the anon and authenticated roles. Anyone with the app can read and write chat rows. Private chats need sign-in before they are safe.
- Only the columns the app needs can be updated: last message preview on conversations, and the read flag on messages.

## 3. Realtime
- messages is added to the realtime publication so open chat windows receive new messages without a reload.

## 4. Notes
1. Each patient can have only one conversation with a given doctor or pharmacy (unique constraint).
2. Deleting a conversation removes its messages.
3. participant_id cannot reference both the doctors and chemistries tables, so it is not a foreign key.
*/

CREATE TABLE IF NOT EXISTS conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  patient_id text NOT NULL CHECK (char_length(patient_id) BETWEEN 1 AND 100),
  participant_type text NOT NULL CHECK (participant_type IN ('doctor', 'pharmacy')),
  participant_id uuid NOT NULL,
  country text NOT NULL CHECK (char_length(country) = 2),
  last_message text NOT NULL DEFAULT '',
  last_message_at timestamptz,
  CONSTRAINT conversations_unique_pair UNIQUE (patient_id, participant_type, participant_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id text NOT NULL CHECK (char_length(sender_id) BETWEEN 1 AND 100),
  sender_type text NOT NULL CHECK (sender_type IN ('patient', 'doctor', 'pharmacy')),
  message text NOT NULL CHECK (char_length(trim(message)) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  is_read boolean NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS conversations_patient_idx ON conversations (patient_id);
CREATE INDEX IF NOT EXISTS conversations_participant_idx ON conversations (participant_id);
CREATE INDEX IF NOT EXISTS messages_conversation_idx ON messages (conversation_id, created_at);

ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON conversations TO anon, authenticated;
GRANT UPDATE (last_message, last_message_at) ON conversations TO anon, authenticated;
GRANT SELECT, INSERT ON messages TO anon, authenticated;
GRANT UPDATE (is_read) ON messages TO anon, authenticated;

DROP POLICY IF EXISTS "select_conversations" ON conversations;
CREATE POLICY "select_conversations" ON conversations FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "insert_conversations" ON conversations;
CREATE POLICY "insert_conversations" ON conversations FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "update_conversation_preview" ON conversations;
CREATE POLICY "update_conversation_preview" ON conversations FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "select_messages" ON messages;
CREATE POLICY "select_messages" ON messages FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "insert_messages_in_conversation" ON messages;
CREATE POLICY "insert_messages_in_conversation" ON messages FOR INSERT
  TO anon, authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM conversations c WHERE c.id = conversation_id));

DROP POLICY IF EXISTS "update_message_read_flag" ON messages;
CREATE POLICY "update_message_read_flag" ON messages FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;
END $$;
