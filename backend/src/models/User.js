// Model User: semua query ke tabel `users`.
// Query memakai tanda tanya (?) sebagai parameter -> aman dari SQL Injection.
import db from '../config/database.js'

// Kolom yang boleh dikirim ke frontend (password_hash TIDAK ikut).
const PUBLIC_COLUMNS = `user_id, nama, email, picture_url, role, status, created_at,
  (password_hash IS NOT NULL) AS punya_password, (google_id IS NOT NULL) AS punya_google`

const User = {
  // Dipakai saat login: butuh password_hash, jadi ambil semua kolom.
  async findByEmail(email) {
    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email])
    return rows[0] || null
  },

  async findByGoogleId(googleId) {
    const [rows] = await db.query('SELECT * FROM users WHERE google_id = ?', [googleId])
    return rows[0] || null
  },

  // Tanpa password_hash, aman dikirim sebagai respons API.
  async findById(id) {
    const [rows] = await db.query(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE user_id = ?`, [id])
    return rows[0] || null
  },

  // Akun email-password. Role selalu USER (admin dibuat lewat script seed:admin).
  async createWithPassword({ nama, email, passwordHash }) {
    const [result] = await db.query(
      'INSERT INTO users (nama, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [nama, email, passwordHash, 'USER'],
    )
    return result.insertId
  },

  // Akun yang dibuat dari login Google (tidak punya password).
  async createFromGoogle({ googleId, nama, email, pictureUrl }) {
    const [result] = await db.query(
      'INSERT INTO users (google_id, nama, email, picture_url, role) VALUES (?, ?, ?, ?, ?)',
      [googleId, nama, email, pictureUrl, 'USER'],
    )
    return result.insertId
  },

  async updateNama(id, nama) {
    await db.query('UPDATE users SET nama = ? WHERE user_id = ?', [nama, id])
  },

  // ----- untuk Admin -----
  async listAll() {
    const [rows] = await db.query(`SELECT ${PUBLIC_COLUMNS} FROM users ORDER BY user_id`)
    return rows
  },

  async updateStatus(id, status) {
    await db.query('UPDATE users SET status = ? WHERE user_id = ?', [status, id])
  },
}

export default User
