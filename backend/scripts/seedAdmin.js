// Membuat akun Admin untuk pengembangan lokal.
//   npm run seed:admin
// Email & password dibaca dari file .env (ADMIN_EMAIL, ADMIN_PASSWORD),
// jadi password TIDAK tertulis di source code. Ini satu-satunya cara membuat Admin:
// registrasi lewat web selalu menghasilkan role USER.
import 'dotenv/config'
import bcrypt from 'bcryptjs'
import db from '../src/config/database.js'

const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase()
const nama = process.env.ADMIN_NAME || 'Administrator'
const password = process.env.ADMIN_PASSWORD || ''

if (!email || password.length < 8) {
  console.error('Isi ADMIN_EMAIL dan ADMIN_PASSWORD (minimal 8 karakter) di file .env dulu.')
  process.exit(1)
}

const passwordHash = await bcrypt.hash(password, 10)
const [rows] = await db.query('SELECT user_id FROM users WHERE email = ?', [email])

if (rows.length > 0) {
  // Email sudah ada: jadikan ADMIN, aktifkan, dan atur ulang password
  await db.query(
    "UPDATE users SET role = 'ADMIN', status = 'AKTIF', password_hash = ? WHERE email = ?",
    [passwordHash, email],
  )
  console.log(`Akun ${email} sudah ada: diubah menjadi ADMIN.`)
} else {
  await db.query(
    "INSERT INTO users (nama, email, password_hash, role) VALUES (?, ?, ?, 'ADMIN')",
    [nama, email, passwordHash],
  )
  console.log(`Akun Admin ${email} berhasil dibuat.`)
}
await db.end()
