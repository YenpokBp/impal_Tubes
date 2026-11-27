-- =====================================================================
-- schema.sql : struktur LENGKAP database Smart Recipe Generator
-- Pakai file ini HANYA untuk instalasi baru (database masih kosong).
-- Kalau sudah punya database lama (dari smart_recipe_db.sql), jangan pakai
-- file ini, tapi jalankan database/migrations/001_sesuaikan_dengan_skpl.sql
-- =====================================================================

CREATE DATABASE IF NOT EXISTS smart_recipe_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE smart_recipe_db;

-- ---------------------------------------------------------------------
-- users : akun pengguna. Mendukung 2 cara login:
--   * email + password  -> password_hash terisi, google_id NULL
--   * Google            -> google_id terisi, password_hash NULL
-- ---------------------------------------------------------------------
CREATE TABLE users (
  user_id       INT NOT NULL AUTO_INCREMENT,
  google_id     VARCHAR(255) NULL,
  password_hash VARCHAR(255) NULL,
  email         VARCHAR(255) NOT NULL,
  nama          VARCHAR(255) NOT NULL,
  picture_url   TEXT NULL,
  role          ENUM('USER','ADMIN') NOT NULL DEFAULT 'USER',
  status        ENUM('AKTIF','NONAKTIF') NOT NULL DEFAULT 'AKTIF',
  created_at    TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  UNIQUE KEY email (email),
  UNIQUE KEY google_id (google_id),
  -- Setiap akun wajib punya minimal satu metode login
  CONSTRAINT chk_users_auth CHECK (password_hash IS NOT NULL OR google_id IS NOT NULL)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- preferences : preferensi diet & alergi (1 baris per pengguna)
-- allergies disimpan sebagai teks dipisah koma, contoh: "Kacang,Seafood"
-- ---------------------------------------------------------------------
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

-- ---------------------------------------------------------------------
-- ingredients : MASTER data bahan makanan (sumber autocomplete, dikelola Admin)
-- ---------------------------------------------------------------------
CREATE TABLE ingredients (
  ingredient_id INT NOT NULL AUTO_INCREMENT,
  nama_bahan    VARCHAR(255) NOT NULL,
  kategori      VARCHAR(100) NOT NULL DEFAULT 'Lainnya',
  created_at    TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (ingredient_id),
  UNIQUE KEY uq_nama_bahan (nama_bahan)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- recipes : resep hasil AI = riwayat resep milik pengguna
-- (bahan, langkah, dan filter disimpan di 3 tabel di bawah)
-- ---------------------------------------------------------------------
CREATE TABLE recipes (
  recipe_id         INT NOT NULL AUTO_INCREMENT,
  user_id           INT NOT NULL,
  title             VARCHAR(255) NOT NULL,
  prep_time_minutes INT NOT NULL DEFAULT 0,
  servings          INT NOT NULL DEFAULT 1,
  calories          FLOAT DEFAULT NULL,
  protein           FLOAT DEFAULT NULL,
  carbs             FLOAT DEFAULT NULL,
  fat               FLOAT DEFAULT NULL,
  disclaimer_text   TEXT NULL,
  created_at        TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (recipe_id),
  KEY idx_user_recipes (user_id),
  CONSTRAINT recipes_ibfk_1 FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Filter yang dipakai saat resep dibuat (diet & alergi)
CREATE TABLE recipe_filters (
  filter_id        INT NOT NULL AUTO_INCREMENT,
  recipe_id        INT NOT NULL,
  max_cooking_time INT DEFAULT NULL,
  diet_type        VARCHAR(100) DEFAULT NULL,
  allergies        TEXT,
  PRIMARY KEY (filter_id),
  KEY recipe_id (recipe_id),
  CONSTRAINT recipe_filters_ibfk_1 FOREIGN KEY (recipe_id) REFERENCES recipes (recipe_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Daftar bahan di dalam sebuah resep (MAIN = bahan utama, PANTRY = bahan dapur)
CREATE TABLE recipe_ingredients (
  ingredient_id   INT NOT NULL AUTO_INCREMENT,
  recipe_id       INT NOT NULL,
  ingredient_name VARCHAR(255) NOT NULL,
  category        ENUM('MAIN','PANTRY') NOT NULL,
  PRIMARY KEY (ingredient_id),
  KEY idx_recipe_ingredients (recipe_id),
  CONSTRAINT recipe_ingredients_ibfk_1 FOREIGN KEY (recipe_id) REFERENCES recipes (recipe_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Langkah-langkah memasak (panduan memasak)
CREATE TABLE recipe_instructions (
  instruction_id   INT NOT NULL AUTO_INCREMENT,
  recipe_id        INT NOT NULL,
  step_number      INT NOT NULL,
  instruction_text TEXT NOT NULL,
  PRIMARY KEY (instruction_id),
  KEY idx_recipe_instructions (recipe_id, step_number),
  CONSTRAINT recipe_instructions_ibfk_1 FOREIGN KEY (recipe_id) REFERENCES recipes (recipe_id) ON DELETE CASCADE
) ENGINE=InnoDB;
