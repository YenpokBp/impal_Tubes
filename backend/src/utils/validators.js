// Aturan validasi sisi server untuk akun. Dipakai AuthController dan UserController.
// Setiap fungsi mengembalikan pesan error (string), atau '' kalau datanya valid.
// Aturan ini sama dengan validasi di frontend; backend tetap wajib memeriksa
// karena API bisa dipanggil langsung (Postman) tanpa melewati frontend.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateNama(nama) {
  if (typeof nama !== 'string') return 'Nama wajib diisi.'
  const panjang = nama.trim().length
  if (panjang < 2 || panjang > 100) return 'Nama harus 2 sampai 100 karakter.'
  return ''
}

export function validateEmail(email) {
  if (typeof email !== 'string' || !EMAIL_RE.test(email.trim()) || email.length > 255) {
    return 'Format email belum benar.'
  }
  return ''
}

// Minimal 8 karakter, ada huruf dan angka.
// Maksimal 72 BYTE karena bcrypt hanya membaca 72 byte pertama (emoji = 4 byte).
export function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 8) return 'Password minimal 8 karakter.'
  if (Buffer.byteLength(password, 'utf8') > 72) return 'Password maksimal 72 karakter.'
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) return 'Password harus kombinasi huruf dan angka.'
  return ''
}
