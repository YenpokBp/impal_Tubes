// rateLimiter: membatasi jumlah permintaan dalam rentang waktu tertentu.
// Dipakai di dua tempat:
//   - login           : mencegah orang menebak password berulang-ulang (brute force)
//   - generate resep  : setiap generate memakai kuota Cloudflare Workers AI, jadi harus dibatasi
//
// Cara kerja: hitung permintaan per "kunci" (pengguna atau alamat IP). Kalau sudah
// melewati batas dalam satu jendela waktu, jawab 429 (Too Many Requests).
// Hitungan disimpan di memori server, cukup untuk satu server (kasus proyek ini).

export function rateLimit({ windowMs, max, message }) {
  const counters = new Map() // kunci -> { count, resetAt }

  return (req, res, next) => {
    // Sudah login -> hitung per pengguna. Belum login (mis. halaman login) -> hitung per IP.
    const key = req.user ? `user:${req.user.user_id}` : `ip:${req.ip}`
    const now = Date.now()

    let entry = counters.get(key)
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs } // mulai jendela waktu baru
      counters.set(key, entry)
    }

    entry.count += 1
    if (entry.count > max) {
      return res.status(429).json({ message })
    }
    next()
  }
}

const MENIT = 60 * 1000

// Login: maksimal 20 percobaan per 15 menit per IP.
export const loginLimiter = rateLimit({
  windowMs: 15 * MENIT,
  max: 20,
  message: 'Terlalu banyak percobaan login. Silakan coba lagi dalam 15 menit.',
})

// Generate resep: maksimal 15 kali per 10 menit per pengguna.
// Dipasang SETELAH authMiddleware supaya req.user sudah ada.
export const generateLimiter = rateLimit({
  windowMs: 10 * MENIT,
  max: 15,
  message: 'Anda terlalu sering membuat resep. Silakan tunggu beberapa menit.',
})
