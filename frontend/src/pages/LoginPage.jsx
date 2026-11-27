import { useEffect, useRef, useState } from 'react'
import Icon from '../components/Icon.jsx'
import { api } from '../api.js'
import logoChef from '../assets/logo-chef.png'
import './LoginPage.css'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID

function passwordStrength(pw) {
  let score = 0
  if (pw.length >= 8) score++
  if (/[a-zA-Z]/.test(pw) && /\d/.test(pw)) score++
  if (pw.length >= 12 || /[^a-zA-Z0-9]/.test(pw)) score++
  return score
}

export default function LoginPage({ onLogin }) {
  const [mode, setMode] = useState('masuk')
  const [nama, setNama] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [touched, setTouched] = useState({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const googleBtnRef = useRef(null)

  // Menyiapkan tombol "Login dengan Google" (Google Identity Services).
  // Alurnya: user pilih akun Google -> Google memberi ID Token ke fungsi di bawah ->
  // kita kirim ID Token itu ke backend, yang akan memverifikasinya.
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return

    async function handleGoogleResponse(response) {
      setLoading(true)
      setError('')
      try {
        const data = await api('/auth/google', { method: 'POST', body: { credential: response.credential } })
        onLogin(data)
      } catch (err) {
        setError(err.message)
        setLoading(false)
      }
    }

    function setupButton() {
      window.google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: handleGoogleResponse })
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline', size: 'large', text: 'signin_with', locale: 'id',
      })
    }

    if (window.google?.accounts?.id) {
      setupButton()
      return
    }
    // Skrip Google belum dimuat. Pakai ulang kalau sudah pernah ditambahkan (mode dev React memanggil effect 2x).
    const SRC = 'https://accounts.google.com/gsi/client'
    let script = document.querySelector(`script[src="${SRC}"]`)
    if (!script) {
      script = document.createElement('script')
      script.src = SRC
      script.async = true
      document.body.appendChild(script)
    }
    script.addEventListener('load', setupButton)
    script.addEventListener('error', () => setError('Tidak dapat memuat Login Google. Periksa koneksi internet Anda.'))
    return () => script.removeEventListener('load', setupButton)
  }, [onLogin])

  const isRegister = mode === 'daftar'
  const strength = passwordStrength(password)

  const errors = {
    nama: isRegister && nama.trim().length < 2 ? 'Nama minimal 2 karakter.' : '',
    email: !EMAIL_RE.test(email) ? 'Format email belum benar, contoh: nama@email.com.' : '',
    password: !password
      ? 'Password wajib diisi.'
      : isRegister && strength < 2
        ? 'Minimal 8 karakter dengan kombinasi huruf dan angka.'
        : '',
  }
  const valid = !errors.nama && !errors.email && !errors.password

  const touch = (field) => setTouched((t) => ({ ...t, [field]: true }))

  async function handleSubmit(e) {
    e.preventDefault()
    if (!valid || loading) return
    setLoading(true)
    setError('')
    try {
      // Kirim ke backend. Backend yang menentukan role (bukan frontend) dan
      // mengembalikan token JWT.
      const path = isRegister ? '/auth/register' : '/auth/login'
      const body = isRegister ? { nama: nama.trim(), email, password } : { email, password }
      const data = await api(path, { method: 'POST', body })
      onLogin(data) // { token, user }
    } catch (err) {
      setError(err.message)
      setLoading(false)
    }
  }

  function switchMode(next) {
    setMode(next)
    setTouched({})
    setError('')
  }

  return (
    <main className="login">
      <section className="login-board" aria-hidden="true">
        <div className="board-copy">
          <h1>Isi kulkasmu, biar AI yang cari idenya.</h1>
          <p>Masukkan bahan sisa, pilih diet dan alergi, resep siap dalam hitungan detik.</p>
        </div>

        <img className="board-logo" src={logoChef} alt="" />
      </section>

      <section className="login-panel">
        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <div className="brand">
            <span className="brand-mark"><Icon name="pot" size={22} /></span>
            <span className="brand-name">Smart Recipe Generator</span>
          </div>

          <h2>{isRegister ? 'Buat akun baru' : 'Selamat datang kembali'}</h2>
          <p className="form-sub">
            {isRegister ? 'Daftar untuk menyimpan resep dan preferensi dietmu.' : 'Masuk untuk mulai memasak dari bahan yang ada.'}
          </p>

          {error && (
            <div className="alert" role="alert"><Icon name="alert" size={18} /> {error}</div>
          )}

          {isRegister && (
            <div className="field">
              <label htmlFor="nama">Nama</label>
              <input id="nama" className="field-input" value={nama} autoComplete="name"
                onChange={(e) => setNama(e.target.value)} onBlur={() => touch('nama')}
                aria-invalid={touched.nama && !!errors.nama} placeholder="Nama lengkap" />
              {touched.nama && errors.nama && <p className="field-error">{errors.nama}</p>}
            </div>
          )}

          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" className="field-input" value={email} autoComplete="email"
              onChange={(e) => setEmail(e.target.value)} onBlur={() => touch('email')}
              aria-invalid={touched.email && !!errors.email} placeholder="nama@email.com" />
            {touched.email && errors.email && <p className="field-error">{errors.email}</p>}
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <div className="pw-wrap">
              <input id="password" type={showPw ? 'text' : 'password'} className="field-input" value={password}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                onChange={(e) => setPassword(e.target.value)} onBlur={() => touch('password')}
                aria-invalid={touched.password && !!errors.password} placeholder="Masukkan password" />
              <button type="button" className="pw-toggle" onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? 'Sembunyikan password' : 'Tampilkan password'}>
                <Icon name={showPw ? 'eyeoff' : 'eye'} size={18} />
              </button>
            </div>
            {isRegister && password && (
              <div className="strength" aria-live="polite">
                <div className="strength-bar">
                  {[1, 2, 3].map((n) => <span key={n} className={n <= strength ? `on s${strength}` : ''} />)}
                </div>
                <span>{['Lemah', 'Lemah', 'Cukup', 'Kuat'][strength]}</span>
              </div>
            )}
            {touched.password && errors.password && <p className="field-error">{errors.password}</p>}
          </div>

          <button type="submit" className="btn submit" disabled={!valid || loading}>
            {loading ? 'Memproses...' : isRegister ? 'Daftar' : 'Masuk'}
          </button>

          {GOOGLE_CLIENT_ID ? (
            <>
              <p className="or-divider"><span>atau</span></p>
              <div className="google-btn" ref={googleBtnRef} />
            </>
          ) : (
            import.meta.env.DEV && (
              <p className="hint">Login Google belum aktif: isi VITE_GOOGLE_CLIENT_ID di frontend/.env.</p>
            )
          )}

          <p className="switch">
            {isRegister ? 'Sudah punya akun?' : 'Belum punya akun?'}{' '}
            <button type="button" onClick={() => switchMode(isRegister ? 'masuk' : 'daftar')}>
              {isRegister ? 'Masuk' : 'Daftar sekarang'}
            </button>
          </p>
        </form>
      </section>
    </main>
  )
}
