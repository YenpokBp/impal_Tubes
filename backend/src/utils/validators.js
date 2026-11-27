// Aturan validasi sisi server. Dipakai oleh routes/auth.js.
// Ringkasan aturan (acuan "Hasil diharapkan" pada pengujian):
//   Email    : wajib, format valid, tanpa titik berurutan, maks 255 karakter
//   Nama     : (registrasi) 2-100 karakter, hanya huruf, spasi, titik, apostrof, tanda hubung
//   Password : (registrasi) 8-72 byte, wajib mengandung huruf dan angka
//              (login) wajib diisi, maks 128 karakter

export const LIMIT = {
  NAMA_MIN: 2,
  NAMA_MAX: 100,
  EMAIL_MAX: 255,
  PASSWORD_MIN: 8,
  PASSWORD_MAX_BYTES: 72, // batas bcrypt
  LOGIN_PASSWORD_MAX: 128,
}

const LOCAL = '[A-Za-z0-9_%+-]+(?:\\.[A-Za-z0-9_%+-]+)*'
const DOMAIN = '(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\\.)+[A-Za-z]{2,}'
const EMAIL_RE = new RegExp(`^(${LOCAL})@${DOMAIN}$`)
const NAMA_RE = /^\p{L}[\p{L}\p{M} .'-]*$/u

const fail = (field, message) => ({ field, message })

export function validateEmail(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return fail('email', 'Email wajib diisi.')
  const email = raw.trim()
  if (email.length > LIMIT.EMAIL_MAX) return fail('email', `Email maksimal ${LIMIT.EMAIL_MAX} karakter.`)
  const m = EMAIL_RE.exec(email)
  if (!m || m[1].length > 64) return fail('email', 'Format email tidak valid.')
  return null
}

export function validateNama(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return fail('nama', 'Nama wajib diisi.')
  const nama = raw.trim()
  if (nama.length < LIMIT.NAMA_MIN) return fail('nama', `Nama minimal ${LIMIT.NAMA_MIN} karakter.`)
  if (nama.length > LIMIT.NAMA_MAX) return fail('nama', `Nama maksimal ${LIMIT.NAMA_MAX} karakter.`)
  if (!NAMA_RE.test(nama)) return fail('nama', 'Nama hanya boleh berisi huruf, spasi, titik, apostrof, dan tanda hubung.')
  return null
}

export function validateRegisterPassword(pw) {
  if (typeof pw !== 'string' || !pw) return fail('password', 'Password wajib diisi.')
  if (Buffer.byteLength(pw, 'utf8') > LIMIT.PASSWORD_MAX_BYTES) {
    return fail('password', `Password maksimal ${LIMIT.PASSWORD_MAX_BYTES} karakter.`)
  }
  if (pw.length < LIMIT.PASSWORD_MIN || !/[A-Za-z]/.test(pw) || !/\d/.test(pw)) {
    return fail('password', 'Password minimal 8 karakter dengan kombinasi huruf dan angka.')
  }
  return null
}

export function validateLoginPassword(pw) {
  if (typeof pw !== 'string' || !pw) return fail('password', 'Password wajib diisi.')
  if (pw.length > LIMIT.LOGIN_PASSWORD_MAX) return fail('password', 'Email atau password salah.')
  return null
}

export const validateRegister = ({ nama, email, password }) =>
  validateNama(nama) || validateEmail(email) || validateRegisterPassword(password)

export const validateLogin = ({ email, password }) =>
  validateEmail(email) || validateLoginPassword(password)
