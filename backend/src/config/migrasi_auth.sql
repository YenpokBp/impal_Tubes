-- Migrasi auth email + password.
-- Jalankan sekali pada database smart_recipe_db (phpMyAdmin tab SQL),
-- atau lewat terminal: npm run migrate (otomatis melewati jika sudah dijalankan).

ALTER TABLE `users`
  ADD COLUMN `password_hash` VARCHAR(255) NULL AFTER `email`,
  MODIFY `google_id` VARCHAR(255) NULL;
