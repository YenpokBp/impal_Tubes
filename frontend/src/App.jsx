import { useCallback, useEffect, useState } from 'react'
import LoginPage from './pages/LoginPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import { api, getToken, setToken, clearToken } from './api.js'

export default function App() {
  const [user, setUser] = useState(null)
  // Kalau ada token tersimpan, kita perlu memeriksanya dulu ke backend
  const [checking, setChecking] = useState(() => !!getToken())

  // Saat halaman dibuka: cek apakah token lama masih berlaku
  useEffect(() => {
    if (!getToken()) return
    api('/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => clearToken())
      .finally(() => setChecking(false))
  }, [])

  // Kalau backend menjawab 401 (token kedaluwarsa), otomatis keluar
  useEffect(() => {
    const onUnauthorized = () => { clearToken(); setUser(null) }
    window.addEventListener('srg:unauthorized', onUnauthorized)
    return () => window.removeEventListener('srg:unauthorized', onUnauthorized)
  }, [])

  // Dipanggil LoginPage setelah login/registrasi/Google berhasil
  const handleLogin = useCallback(({ token, user }) => {
    setToken(token)
    setUser(user)
  }, [])

  // Logout JWT: cukup hapus token di browser
  function handleLogout() {
    clearToken()
    setUser(null)
  }

  if (checking) return <p style={{ padding: 40 }}>Memuat...</p>
  if (!user) return <LoginPage onLogin={handleLogin} />
  return <DashboardPage user={user} onLogout={handleLogout} onUserChange={setUser} />
}
