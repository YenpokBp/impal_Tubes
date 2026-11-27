-- =====================================================================
-- Migration 001 : menyesuaikan database LAMA (smart_recipe_db.sql) dengan SKPL
-- Data lama (users & recipes) TIDAK dihapus.
--
-- Jalankan SATU KALI pada database yang dibuat dari smart_recipe_db.sql:
--   mysql -u root -p smart_recipe_db < database/migrations/001_sesuaikan_dengan_skpl.sql
-- =====================================================================

USE smart_recipe_db;

-- 1) users: dukung login email-password DAN Google, tambah role & status
ALTER TABLE users
  MODIFY google_id VARCHAR(255) NULL,                                   -- sebelumnya NOT NULL
  ADD COLUMN password_hash VARCHAR(255) NULL AFTER google_id,           -- baru
  ADD COLUMN role ENUM('USER','ADMIN') NOT NULL DEFAULT 'USER' AFTER picture_url,
  ADD COLUMN status ENUM('AKTIF','NONAKTIF') NOT NULL DEFAULT 'AKTIF' AFTER role;

-- Setiap akun wajib punya minimal satu metode login
-- (data lama aman karena semua user lama sudah punya google_id)
ALTER TABLE users
  ADD CONSTRAINT chk_users_auth CHECK (password_hash IS NOT NULL OR google_id IS NOT NULL);

-- 2) preferences: preferensi diet & alergi per pengguna (tabel baru)
CREATE TABLE preferences (
  preference_id INT NOT NULL AUTO_INCREMENT,
  user_id       INT NOT NULL,
  diet_type     VARCHAR(100) NOT NULL DEFAULT 'Tidak ada',
  allergies     TEXT NULL,
  updated_at    TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (preference_id),
  UNIQUE KEY uq_preferences_user (user_id),
  CONSTRAINT fk_preferences_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3) ingredients: master data bahan untuk autocomplete (tabel baru)
CREATE TABLE ingredients (
  ingredient_id INT NOT NULL AUTO_INCREMENT,
  nama_bahan    VARCHAR(255) NOT NULL,
  kategori      VARCHAR(100) NOT NULL DEFAULT 'Lainnya',
  created_at    TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (ingredient_id),
  UNIQUE KEY uq_nama_bahan (nama_bahan)
) ENGINE=InnoDB;

-- 4) recipes: tambah kolom disclaimer (FR-07)
ALTER TABLE recipes
  ADD COLUMN disclaimer_text TEXT NULL AFTER fat;
