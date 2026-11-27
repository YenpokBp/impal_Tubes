// Semua komunikasi dengan backend lewat file ini.
// Satu alamat API (dari .env), dan token login otomatis ikut di setiap permintaan.

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
const TOKEN_KEY = 'srg_token'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

// Error khusus supaya komponen bisa membaca pesan dan kode status (401, 404, dst).
export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

// Contoh: await api('/recipes')
//         await api('/auth/login', { method: 'POST', body: { email, password } })
export async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(API_URL + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    // Server mati / tidak ada internet
    throw new ApiError('Gagal terhubung ke server. Silakan coba beberapa saat lagi.', 0)
  }

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    // 401 saat membawa token = sesi habis. App.jsx mendengarkan event ini lalu logout.
    if (response.status === 401 && token) window.dispatchEvent(new Event('srg:unauthorized'))
    throw new ApiError(data.message || 'Terjadi kesalahan pada server.', response.status)
  }
  return data
}
