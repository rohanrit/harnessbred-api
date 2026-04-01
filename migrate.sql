-- ============================================================
-- HarnessBred API - Firebase Auth & RBAC Schema Migration
-- Run this on your sbtprod database (AWS RDS MySQL)
-- ============================================================

-- Step 1: Add firebase_uid and role columns to users table
ALTER TABLE users 
  ADD COLUMN IF NOT EXISTS firebase_uid VARCHAR(255) UNIQUE AFTER email,
  ADD COLUMN IF NOT EXISTS role ENUM('admin', 'owner', 'trainer', 'member') NOT NULL DEFAULT 'member' AFTER firebase_uid;

-- Step 2: Make the password column nullable (Firebase users have no local password)
ALTER TABLE users 
  MODIFY COLUMN password VARCHAR(255) NULL;

-- Step 3: Add owner_id column to horses table (links to users.firebase_uid)
ALTER TABLE horses 
  ADD COLUMN IF NOT EXISTS owner_id VARCHAR(255) AFTER damSireName;

-- Step 4: Add an index on firebase_uid for fast lookups
ALTER TABLE users 
  ADD INDEX IF NOT EXISTS idx_firebase_uid (firebase_uid);

-- ============================================================
-- Verify the schema changes
-- ============================================================
DESCRIBE users;
DESCRIBE horses;
