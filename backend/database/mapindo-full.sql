-- Mapindo: fresh, empty MySQL/MariaDB database only. No production data.
-- Includes authentication migration and example rewards. Run once.
SET NAMES utf8mb4;
CREATE TABLE users (
 id VARCHAR(64) PRIMARY KEY, name VARCHAR(255) NOT NULL,
 email VARCHAR(190) NOT NULL UNIQUE, phone VARCHAR(40) NOT NULL,
 password VARCHAR(255) NOT NULL, role VARCHAR(24) NOT NULL DEFAULT 'customer',
 avatar_url LONGTEXT, saved_payment_methods LONGTEXT,
 points INT NOT NULL DEFAULT 0, total_earned_points INT NOT NULL DEFAULT 0,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE vehicles (
 id VARCHAR(64) PRIMARY KEY, user_id VARCHAR(64) NOT NULL,
 brand VARCHAR(128), model VARCHAR(128), year VARCHAR(12),
 plate_number VARCHAR(40), color VARCHAR(80), body_class VARCHAR(80),
 paint_type VARCHAR(80), INDEX (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE bookings (
 id VARCHAR(64) PRIMARY KEY, booking_code VARCHAR(80), user_id VARCHAR(64) NOT NULL,
 customer_name VARCHAR(255), vehicle_json LONGTEXT, service_ids_json LONGTEXT,
 service_label TEXT, scheduled_date VARCHAR(40), scheduled_time VARCHAR(40),
 damage_items_json LONGTEXT, additional_photos_requested TINYINT DEFAULT 0,
 additional_photos_reason TEXT, accuracy_confirmed TINYINT DEFAULT 0,
 status VARCHAR(80), quote_json LONGTEXT, locked_quote_json LONGTEXT,
 timeline_json LONGTEXT, inspection_result_json LONGTEXT, qc_result_json LONGTEXT,
 payment_json LONGTEXT, review_json LONGTEXT, points_awarded INT DEFAULT 0,
 created_at VARCHAR(40), INDEX (user_id), INDEX (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE notifications (
 id VARCHAR(64) PRIMARY KEY, user_id VARCHAR(64), title VARCHAR(255),
 message TEXT, type VARCHAR(80), booking_id VARCHAR(64), is_read TINYINT DEFAULT 0,
 created_at VARCHAR(40), INDEX (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE rewards (
 id INT AUTO_INCREMENT PRIMARY KEY, title VARCHAR(255) NOT NULL,
 description TEXT, points_required INT NOT NULL, discount_value INT NOT NULL,
 is_active TINYINT NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE user_rewards (
 id INT AUTO_INCREMENT PRIMARY KEY, user_id VARCHAR(64) NOT NULL,
 reward_id INT NOT NULL, reward_title VARCHAR(255), voucher_code VARCHAR(100) UNIQUE,
 status VARCHAR(40) DEFAULT 'available', redeemed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 INDEX (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Migration: 001_auth_lockout_reset.sql
-- Adds Account Lockout, Password Reset Tokens, Active Sessions, and Rate Limiting
-- Preserves all existing users, bookings, vehicles, notifications, and rewards data.

-- 1. Add lockout tracking columns to existing `users` table
ALTER TABLE users
  ADD COLUMN failed_login_attempts INT NOT NULL DEFAULT 0,
  ADD COLUMN is_locked TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN locked_at DATETIME NULL;

-- 2. Table for single-use, 15-minute expiring password reset tokens (hashed only)
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_prt_token_hash (token_hash),
  INDEX idx_prt_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Table for active user sessions (allows invalidating all sessions on password reset)
CREATE TABLE IF NOT EXISTS user_sessions (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_us_user_id (user_id),
  INDEX idx_us_token_hash (token_hash)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Table for backend rate limiting (login & forgot-password requests)
CREATE TABLE IF NOT EXISTS auth_rate_limits (
  id INT AUTO_INCREMENT PRIMARY KEY,
  rate_key VARCHAR(128) NOT NULL,
  attempts INT NOT NULL DEFAULT 1,
  window_start DATETIME NOT NULL,
  UNIQUE KEY uq_rate_key (rate_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Optional examples for an empty development database only. Run once.
INSERT INTO rewards (title, description, points_required, discount_value) VALUES
('Demo voucher 1', 'Example discount in IDR', 100, 10000),
('Demo voucher 2', 'Example discount in IDR', 250, 25000),
('Demo voucher 3', 'Example discount in IDR', 500, 50000);
