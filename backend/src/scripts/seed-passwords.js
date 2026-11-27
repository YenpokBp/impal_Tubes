import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { pool } from '../config/db.js'

// Mengisi password untuk akun lama yang belum punya password_hash.
const password = process.env.SEED_PASSWORD || 'Resep12345'
const hash = await bcrypt.hash(password, 10)
const [r] = await pool.execute('UPDATE users SET password_hash = ? WHERE password_hash IS NULL', [hash])
console.log(`${r.affectedRows} akun diperbarui. Password awal: ${password}`)
const [rows] = await pool.query('SELECT email FROM users ORDER BY user_id')
rows.forEach((u) => console.log(' -', u.email))
await pool.end()
