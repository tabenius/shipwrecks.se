-- Migration: Add avatar support to users table
-- Run with: docker exec -i postgres psql -U shipwrecks -d shipwrecks < server/migrations/003-user-avatar.sql

-- Add avatar_url column to users table
ALTER TABLE users
ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(512);

-- Add bio column for user profile
ALTER TABLE users
ADD COLUMN IF NOT EXISTS bio TEXT;

-- Add updated_at timestamp
ALTER TABLE users
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- Create trigger to auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Only create trigger if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_users_updated_at') THEN
        CREATE TRIGGER update_users_updated_at
            BEFORE UPDATE ON users
            FOR EACH ROW
            EXECUTE FUNCTION update_updated_at_column();
    END IF;
END
$$;

-- Create index on updated_at for sorting
CREATE INDEX IF NOT EXISTS idx_users_updated_at ON users(updated_at);
