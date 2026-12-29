/*
# Create AI Doctor conversation history

1. New Tables
- `ai_conversations`: one row per AI Doctor chat session. Holds the owner id (the browser's actor id), the patient's country, and the creation time.
- `ai_messages`: each message in an AI Doctor chat. `role` is `user` or `assistant`. `content` is limited to 4000 characters.

2. Security
- RLS enabled on both tables.
- No sign-in exists, so policies target `anon` and `authenticated`.
- Grants are limited to SELECT and INSERT. No updates or deletes are exposed.

3. Notes
- Ownership is a browser-stored id, so it is not private until real sign-in is added.
*/

CREATE TABLE IF NOT EXISTS ai_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL CHECK (char_length(user_id) BETWEEN 1 AND 100),
  country text NOT NULL CHECK (char_length(country) = 2),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ai_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL CHECK (char_length(btrim(content)) BETWEEN 1 AND 4000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ai_conversations_user_id_idx ON ai_conversations (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS ai_messages_conversation_idx ON ai_messages (conversation_id, created_at);

ALTER TABLE ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_messages ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON ai_conversations TO anon, authenticated;
GRANT SELECT, INSERT ON ai_messages TO anon, authenticated;

DROP POLICY IF EXISTS "select_ai_conversations" ON ai_conversations;
CREATE POLICY "select_ai_conversations" ON ai_conversations FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "insert_ai_conversations" ON ai_conversations;
CREATE POLICY "insert_ai_conversations" ON ai_conversations FOR INSERT
  TO anon, authenticated WITH CHECK (char_length(user_id) BETWEEN 1 AND 100);

DROP POLICY IF EXISTS "select_ai_messages" ON ai_messages;
CREATE POLICY "select_ai_messages" ON ai_messages FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "insert_ai_messages" ON ai_messages;
CREATE POLICY "insert_ai_messages" ON ai_messages FOR INSERT
  TO anon, authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM ai_conversations c WHERE c.id = conversation_id)
  );
