import 'dotenv/config'
import bcrypt from 'bcryptjs'
import db from '../config/database.js'

// Mengisi password untuk akun lama yang belum punya password_hash.
// Tidak ada password bawaan: password yang tertulis di source code diketahui semua orang.
const password = process.env.SEED_PASSWORD || ''
if (password.length < 12) {
  console.error('Isi SEED_PASSWORD (minimal 12 karakter) di file .env dulu. Jangan memakai password yang mudah ditebak.')
  process.exit(1)
}
const hash = await bcrypt.hash(password, 10)
const [r] = await db.execute('UPDATE users SET password_hash = ? WHERE password_hash IS NULL', [hash])
console.log(`${r.affectedRows} akun diperbarui. Minta setiap pengguna mengganti password setelah login pertama.`)
const [rows] = await db.query('SELECT email FROM users ORDER BY user_id')
rows.forEach((u) => console.log(' -', u.email))
await db.end()
