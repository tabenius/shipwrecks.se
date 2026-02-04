-- 05-fix-missing.sql
-- Fixes missing columns and tables from partial migrations

-- Add missing owner_id column to groups table
ALTER TABLE groups ADD COLUMN IF NOT EXISTS owner_id VARCHAR(255) REFERENCES users(id) ON DELETE SET NULL;

-- Add missing starred column to wrecks table
ALTER TABLE wrecks ADD COLUMN IF NOT EXISTS starred BOOLEAN DEFAULT FALSE;

-- Add missing note_visibility column to wrecks table
ALTER TABLE wrecks ADD COLUMN IF NOT EXISTS note_visibility VARCHAR(20) DEFAULT 'private';

-- Create images table if it doesn't exist
CREATE TABLE IF NOT EXISTS images (
    id VARCHAR(255) PRIMARY KEY,
    wreck_id VARCHAR(255) REFERENCES wrecks(id) ON DELETE CASCADE,
    data BYTEA NOT NULL,
    filename VARCHAR(500),
    size INTEGER,
    mime_type VARCHAR(100),
    uploaded_by VARCHAR(255) REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create index for wreck images lookup
CREATE INDEX IF NOT EXISTS idx_images_wreck_id ON images(wreck_id);

-- Add comments
COMMENT ON TABLE images IS 'Stores user-uploaded images attached to wrecks';
COMMENT ON COLUMN wrecks.starred IS 'Whether the wreck is starred/favorited by a user';
COMMENT ON COLUMN wrecks.note_visibility IS 'Visibility of user notes: private, group, or public';
COMMENT ON COLUMN groups.owner_id IS 'User ID of the group owner/creator';
