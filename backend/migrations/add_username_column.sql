-- Add username column to users table
-- This migration adds username-based authentication support

-- Add username column
ALTER TABLE users 
ADD COLUMN username VARCHAR(255) UNIQUE NOT NULL AFTER id;

-- Add index for faster lookups
CREATE INDEX idx_username ON users(username);

-- Update existing admin user with username 'admin'
UPDATE users 
SET username = 'admin' 
WHERE email = 'admin@plasticflow.com';
