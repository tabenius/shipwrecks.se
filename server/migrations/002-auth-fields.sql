-- Migration: Add authentication fields to users table
-- These fields support email verification and password reset functionality

-- Add email verification columns
ALTER TABLE users
ADD COLUMN IF NOT EXISTS email_verified BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS verification_token VARCHAR(64),
ADD COLUMN IF NOT EXISTS verification_expires TIMESTAMP;

-- Add password reset columns
ALTER TABLE users
ADD COLUMN IF NOT EXISTS reset_token VARCHAR(64),
ADD COLUMN IF NOT EXISTS reset_expires TIMESTAMP;

-- Create index for token lookups
CREATE INDEX IF NOT EXISTS idx_users_verification_token ON users(verification_token) WHERE verification_token IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_users_reset_token ON users(reset_token) WHERE reset_token IS NOT NULL;

-- Update existing users to be email_verified (grandfather in existing accounts)
UPDATE users SET email_verified = true WHERE email_verified IS NULL;

-- Add comment explaining the columns
COMMENT ON COLUMN users.email_verified IS 'Whether the user has verified their email address';
COMMENT ON COLUMN users.verification_token IS 'Token for email verification (expires after 24h)';
COMMENT ON COLUMN users.verification_expires IS 'Expiration time for verification token';
COMMENT ON COLUMN users.reset_token IS 'Token for password reset (expires after 24h)';
COMMENT ON COLUMN users.reset_expires IS 'Expiration time for reset token';
