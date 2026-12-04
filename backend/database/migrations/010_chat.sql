-- Run on an existing database (after 009):
--   psql -U postgres -d role_app -f database/migrations/010_chat.sql
-- (schema.sql already has these changes for new databases)
-- Chat: one thread per match (matches.id). Messages are text, a file, or the job seeker's resume.

-- ---------- chat_messages ----------
-- file: kept like resumes (Cloudinary "chats/<match id>", authenticated; or encrypted under DOCUMENT_DIR when
-- Cloudinary is not set up). resume = the sender's default resume at the time it is opened (job seekers only)
CREATE TABLE IF NOT EXISTS chat_messages (
    id                   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    match_id             BIGINT NOT NULL REFERENCES matches (id) ON DELETE CASCADE,
    sender_id            BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    kind                 VARCHAR(8) NOT NULL CHECK (kind IN ('text', 'file', 'resume')),
    body                 VARCHAR(2000),                 -- text
    file_name            VARCHAR(256),
    file_type            VARCHAR(8) CHECK (file_type IN ('pdf', 'jpg', 'png', 'doc', 'docx')),
    file_size            INT,
    storage              VARCHAR(16) CHECK (storage IN ('local', 'cloudinary')),
    stored_name          VARCHAR(128),
    cloudinary_public_id VARCHAR(256),
    is_deleted           SMALLINT NOT NULL DEFAULT 0 CHECK (is_deleted IN (0, 1)),
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chat_messages_content CHECK (
        (kind = 'text' AND body IS NOT NULL)
        OR (kind = 'file' AND file_name IS NOT NULL AND (stored_name IS NOT NULL OR cloudinary_public_id IS NOT NULL))
        OR kind = 'resume')
);
-- A thread page (newest first, or newer than an id) and the unread count both walk this index
CREATE INDEX IF NOT EXISTS idx_chat_messages_match ON chat_messages (match_id, id);
DROP TRIGGER IF EXISTS trg_chat_messages_updated_at ON chat_messages;
CREATE TRIGGER trg_chat_messages_updated_at BEFORE UPDATE ON chat_messages FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------- matches: the thread's last message and how far each side has read ----------
-- Unread for one side = messages of the other side with id > that side's read id
ALTER TABLE matches ADD COLUMN IF NOT EXISTS last_message_id BIGINT;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS last_message_at TIMESTAMPTZ;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS candidate_read_id BIGINT NOT NULL DEFAULT 0;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS employer_read_id BIGINT NOT NULL DEFAULT 0;
-- The chat list: newest conversation first
CREATE INDEX IF NOT EXISTS idx_matches_candidate_chat ON matches (candidate_id, last_message_at DESC NULLS LAST) WHERE is_deleted = 0;
CREATE INDEX IF NOT EXISTS idx_matches_employer_chat ON matches (employer_id, last_message_at DESC NULLS LAST) WHERE is_deleted = 0;
