// AuthController: registrasi, login email-password, login Google, dan "siapa saya".
// Express 5 otomatis meneruskan error dari fungsi async ke error handler di app.js,
// jadi di sini tidak perlu try/catch untuk setiap fungsi.
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { OAuth2Client } from 'google-auth-library'
import User from '../models/User.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Client untuk memverifikasi ID Token Google.
// Diekspor supaya bisa diganti saat pengujian (lihat tests/).
export const googleClient = new OAuth2Client()

// Membuat JWT. Isinya hanya id pengguna; role/status selalu dibaca ulang dari database.
function createToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  })
}

// Password: minimal 8 karakter, ada huruf dan angka (sama dengan aturan di frontend).
// Maksimal 72 karena bcrypt hanya membaca 72 karakter pertama.
function passwordError(password) {
  if (typeof password !== 'string' || password.length < 8) return 'Password minimal 8 karakter.'
  if (password.length > 72) return 'Password maksimal 72 karakter.'
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) return 'Password harus kombinasi huruf dan angka.'
  return ''
}

// POST /api/auth/register
export async function register(req, res) {
  const nama = String(req.body.nama || '').trim()
  const email = String(req.body.email || '').trim().toLowerCase()
  const password = req.body.password

  if (nama.length < 2 || nama.length > 100) {
    return res.status(400).json({ message: 'Nama harus 2 sampai 100 karakter.' })
  }
  if (!EMAIL_RE.test(email) || email.length > 255) {
    return res.status(400).json({ message: 'Format email belum benar.' })
  }
  const pwError = passwordError(password)
  if (pwError) return res.status(400).json({ message: pwError })

  if (await User.findByEmail(email)) {
    return res.status(409).json({ message: 'Email sudah terdaftar.' })
  }

  // Password TIDAK disimpan apa adanya, tapi di-hash dengan bcrypt (10 = tingkat kesulitan).
  const passwordHash = await bcrypt.hash(password, 10)
  let userId
  try {
    userId = await User.createWithPassword({ nama, email, passwordHash })
  } catch (err) {
    // Dua orang mendaftar dengan email sama pada detik yang sama -> ditolak oleh UNIQUE di database
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Email sudah terdaftar.' })
    throw err
  }

  res.status(201).json({ token: createToken(userId), user: await User.findById(userId) })
}

// POST /api/auth/login
export async function login(req, res) {
  const email = String(req.body.email || '').trim().toLowerCase()
  const password = req.body.password
  if (!email || typeof password !== 'string' || !password) {
    return res.status(400).json({ message: 'Email dan password wajib diisi.' })
  }

  const user = await User.findByEmail(email)
  // Pesan sengaja dibuat sama untuk "email tidak ada" dan "password salah"
  // supaya orang jahat tidak bisa menebak email mana yang terdaftar.
  // Akun Google-only (password_hash kosong) juga tidak bisa login lewat sini.
  const passwordCocok = user && user.password_hash && (await bcrypt.compare(password, user.password_hash))
  if (!passwordCocok) {
    return res.status(401).json({ message: 'Email atau password salah.' })
  }
  if (user.status !== 'AKTIF') {
    return res.status(403).json({ message: 'Akun Anda dinonaktifkan. Hubungi admin.' })
  }

  res.json({ token: createToken(user.user_id), user: await User.findById(user.user_id) })
}

// POST /api/auth/google   body: { credential: "<ID Token dari Google>" }
export async function loginWithGoogle(req, res) {
  const credential = req.body.credential
  if (typeof credential !== 'string' || !credential) {
    return res.status(400).json({ message: 'Token Google tidak ditemukan.' })
  }
  if (!process.env.GOOGLE_CLIENT_ID) {
    return res.status(503).json({ message: 'Login Google belum dikonfigurasi di server (GOOGLE_CLIENT_ID kosong).' })
  }

  // 1) Verifikasi token di BACKEND: tanda tangan Google, masa berlaku, dan
  //    "audience" (token ini memang dibuat untuk aplikasi kita, bukan aplikasi lain).
  let google
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    })
    google = ticket.getPayload()
  } catch {
    return res.status(401).json({ message: 'Token Google tidak valid.' })
  }
  if (!google.email || !google.email_verified) {
    return res.status(401).json({ message: 'Email Google belum terverifikasi.' })
  }

  // 2) Cari akun berdasarkan google_id (kolom "sub" milik Google, bukan email)
  let user = await User.findByGoogleId(google.sub)

  if (!user) {
    // 3) Belum ada akun Google ini. Kalau emailnya sudah dipakai akun lain
    //    (misalnya akun email-password), JANGAN digabung otomatis:
    //    orang yang punya email sama belum tentu pemilik akun itu.
    const emailSudahAda = await User.findByEmail(google.email.toLowerCase())
    if (emailSudahAda) {
      return res.status(409).json({
        message: 'Email ini sudah terdaftar dengan email dan password. Silakan masuk memakai email dan password.',
      })
    }
    const userId = await User.createFromGoogle({
      googleId: google.sub,
      nama: google.name || google.email.split('@')[0],
      email: google.email.toLowerCase(),
      pictureUrl: google.picture || null,
    })
    user = { user_id: userId, status: 'AKTIF' }
  }

  if (user.status !== 'AKTIF') {
    return res.status(403).json({ message: 'Akun Anda dinonaktifkan. Hubungi admin.' })
  }

  // 4) Kirim JWT milik aplikasi kita (bukan token Google)
  res.json({ token: createToken(user.user_id), user: await User.findById(user.user_id) })
}

// GET /api/auth/me  (butuh login) : dipakai frontend untuk memeriksa sesi saat halaman dibuka
export async function me(req, res) {
  res.json({ user: req.user })
}
