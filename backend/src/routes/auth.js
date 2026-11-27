import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { pool } from '../config/db.js'
import { validateLogin, validateRegister } from '../utils/validators.js'

const router = Router()
const BCRYPT_COST = 10
// Hash pembanding agar waktu respons login tidak membedakan email terdaftar atau tidak.
const DUMMY_HASH = bcrypt.hashSync('dummy-password-1', BCRYPT_COST)

// Demo RBAC mengikuti frontend: email berawalan "admin" menjadi ADMIN.
// Tidak ada kolom role di tabel users, dan belum ada endpoint yang memakai role ini.
const roleOf = (email) => (email.startsWith('admin') ? 'ADMIN' : 'USER')

function issueSession(row) {
  const user = { id: row.user_id, nama: row.nama, email: row.email, role: roleOf(row.email) }
  const token = jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '2h' })
  return { token, user }
}

router.post('/register', async (req, res, next) => {
  try {
    const body = req.body ?? {}
    const err = validateRegister(body)
    if (err) return res.status(400).json(err)

    const email = body.email.trim().toLowerCase()
    const nama = body.nama.trim().replace(/\s+/g, ' ')

    const [exist] = await pool.execute('SELECT user_id FROM users WHERE email = ?', [email])
    if (exist.length) return res.status(409).json({ field: 'email', message: 'Email sudah terdaftar.' })

    const hash = await bcrypt.hash(body.password, BCRYPT_COST)
    try {
      const [r] = await pool.execute(
        'INSERT INTO users (email, nama, password_hash) VALUES (?, ?, ?)',
        [email, nama, hash],
      )
      return res.status(201).json(issueSession({ user_id: r.insertId, nama, email }))
    } catch (e) {
      if (e.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ field: 'email', message: 'Email sudah terdaftar.' })
      }
      throw e
    }
  } catch (e) {
    next(e)
  }
})

router.post('/login', async (req, res, next) => {
  try {
    const body = req.body ?? {}
    const err = validateLogin(body)
    if (err) return res.status(400).json(err)

    const email = body.email.trim().toLowerCase()
    const [rows] = await pool.execute(
      'SELECT user_id, nama, email, password_hash FROM users WHERE email = ?',
      [email],
    )
    const row = rows[0]
    const ok = await bcrypt.compare(body.password, row?.password_hash || DUMMY_HASH)
    if (!row || !row.password_hash || !ok) {
      return res.status(401).json({ message: 'Email atau password salah.' })
    }
    return res.json(issueSession(row))
  } catch (e) {
    next(e)
  }
})

export default router
