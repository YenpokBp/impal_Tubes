import { pool } from '../config/db.js'

// Menambah kolom password_hash dan melonggarkan google_id. Aman dijalankan berulang.
const [cols] = await pool.query(
  `SELECT COLUMN_NAME FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'password_hash'`,
)
if (cols.length) {
  console.log('Migrasi sudah pernah dijalankan (kolom password_hash sudah ada).')
} else {
  await pool.query(`ALTER TABLE users
    ADD COLUMN password_hash VARCHAR(255) NULL AFTER email,
    MODIFY google_id VARCHAR(255) NULL`)
  console.log('Migrasi berhasil: password_hash ditambahkan, google_id kini boleh NULL.')
}
await pool.end()
