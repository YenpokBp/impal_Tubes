// Middleware = fungsi yang dijalankan SEBELUM controller.
// authMiddleware: "Apakah pengguna sudah login?"
//   1. Ambil token dari header   Authorization: Bearer <token>
//   2. Verifikasi token JWT (tanda tangan & masa berlaku)
//   3. Ambil data pengguna dari DATABASE (role & status selalu yang terbaru)
//   4. Simpan di req.user supaya bisa dipakai controller berikutnya
import jwt from 'jsonwebtoken'
import User from '../models/User.js'

export default async function authMiddleware(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) {
    return res.status(401).json({ message: 'Anda belum login.' })
  }

  let payload
  try {
    // algorithms dikunci ke HS256 (algoritma yang kita pakai saat membuat token)
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] })
  } catch {
    return res.status(401).json({ message: 'Sesi tidak valid atau sudah berakhir. Silakan login lagi.' })
  }

  const user = await User.findById(payload.id)
  if (!user) {
    return res.status(401).json({ message: 'Akun tidak ditemukan. Silakan login lagi.' })
  }
  if (user.status !== 'AKTIF') {
    return res.status(403).json({ message: 'Akun Anda dinonaktifkan. Hubungi admin.' })
  }

  req.user = user // berisi: user_id, nama, email, role, ...
  next()
}
